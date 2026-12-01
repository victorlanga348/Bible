const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const { setImmediate: nextTurn } = require('node:timers/promises');
const { launchDevelopment, assertDevelopmentConfig, assertAiContainer, observeCompilation, startupFailureMessage } = require('./dev.cjs');

test('explains port reservations, occupied ports and command deadlines without exposing raw diagnostics', () => {
  const secret = 'postgresql://owner:private-password@localhost/database';
  const reserved = startupFailureMessage('ensureAiContainer', { stderr: `ports are not available: bind: forbidden by its access permissions ${secret}` });
  assert.match(reserved, /porta.*reservada.*Windows/);
  assert.equal(reserved.includes(secret), false);
  assert.match(startupFailureMessage('ensurePorts', { code: 'EADDRINUSE', message: secret }), /porta.*ocupada/);
  assert.match(startupFailureMessage('ensureAiContainer', { killed: true, stderr: secret }), /tempo limite/);
  const unknown = startupFailureMessage('loadConfig', new Error(secret));
  assert.match(unknown, /loadConfig/);
  assert.equal(unknown.includes(secret), false);
});

function compiler() {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  return child;
}

test('waits for the initial compiler success without requesting an API restart; restarts only after a complete later successful build', async () => {
  const child = compiler();
  let ready = false, restarts = 0;
  const output = [];
  const initial = observeCompilation(child, () => restarts++, chunk => output.push(chunk.toString()));
  initial.then(() => { ready = true; });
  child.stdout.write('Starting compilation in watch mode...\n');
  await nextTurn();
  assert.equal(ready, false);
  child.stdout.write('12:00:00 - Found 0 err');
  await nextTurn();
  assert.equal(ready, false);
  child.stdout.write('ors. Watching for file changes.\n');
  await nextTurn();
  assert.equal(ready, true, 'the API can start after compiler readiness, without waiting for the watcher to exit');
  await initial;
  assert.equal(restarts, 0);
  child.stdout.write('File change detected. Starting incremental compilation...\n');
  child.stdout.write('Found 1 error. Watching for file changes.\n');
  assert.equal(restarts, 0, 'a failed or partial compilation must not restart the API');
  child.stdout.write('Found 2 errors. Watching for file changes.\nFound 0 errors. Watching for file changes.\n');
  assert.equal(restarts, 1);
  assert.equal(output.join('').includes('Found 1 error.'), true);
});

test('initial compiler errors fail startup; exit and spawn failures cannot announce readiness', async () => {
  const child = compiler();
  const initial = observeCompilation(child, () => assert.fail('no API restart'), () => {});
  const rejected = assert.rejects(initial, /Build failed/);
  child.stdout.write('Found 1 error. Watching for file changes.\n');
  child.emit('exit', 0);
  await rejected;
  const crashed = compiler();
  const crashedResult = assert.rejects(observeCompilation(crashed, () => {}, () => {}), /Compiler stopped/);
  crashed.emit('exit', 0);
  await crashedResult;
  const absent = compiler();
  const absentResult = assert.rejects(observeCompilation(absent, () => {}, () => {}), /spawn failed/);
  absent.emit('error', new Error('spawn failed'));
  await absentResult;
});

test('finds existing Docker Desktop in system or per-user installation without guessing an absent path', () => {
  const { findDockerDesktop } = require('./dev.cjs');
  const path = require('node:path');
  const env = { ProgramFiles: 'C:/System', LOCALAPPDATA: 'C:/Local' };
  const system = path.join(env.ProgramFiles, 'Docker', 'Docker', 'Docker Desktop.exe');
  const user = path.join(env.LOCALAPPDATA, 'Programs', 'DockerDesktop', 'Docker Desktop.exe');
  assert.equal(findDockerDesktop(env, file => file === system), system);
  assert.equal(findDockerDesktop(env, file => file === user), user);
  assert.equal(findDockerDesktop(env, () => true), system);
  assert.equal(findDockerDesktop(env, () => false), undefined);
  assert.equal(findDockerDesktop({}, () => true), undefined);
});

const config = { environment: 'development', port: 3000, databaseUrl: 'postgresql://local:technical@localhost:5432/bible_db', jwtSecret: 'technical-test-double'.repeat(3), googleClientId: 'configured', aiHome: 'configured', aiDatabaseUrl: 'configured' };
function container() {
  return { Name: '/biblia-ai-index-development', Config: { Labels: { 'com.biblia.owner': 'ai-assistant', 'com.biblia.target': 'development-index' }, Env: ['POSTGRES_DB=bible_ai', 'POSTGRES_USER=bible_ai_owner'] }, HostConfig: { PortBindings: { '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '55436' }] } } };
}
test('development target keeps the existing local database and all configured integrations', () => {
  assert.doesNotThrow(() => assertDevelopmentConfig(config));
  for (const patch of [{ environment: 'test' }, { databaseUrl: 'postgresql://local:technical@remote:5432/bible_db' }, { databaseUrl: 'postgresql://local:technical@localhost:5432/biblia_test' }, { googleClientId: undefined }, { jwtSecret: undefined }, { aiHome: undefined }, { aiDatabaseUrl: undefined }, { port: 5173 }]) {
    assert.throws(() => assertDevelopmentConfig({ ...config, ...patch }));
  }
});
test('only the existing labelled AI container with a private binding may be started', () => {
  assert.doesNotThrow(() => assertAiContainer(container()));
  for (const mutate of [c => c.Name = '/other', c => c.Config.Labels = {}, c => c.Config.Env = ['POSTGRES_DB=other', 'POSTGRES_USER=bible_ai_owner'], c => c.HostConfig.PortBindings['5432/tcp'][0].HostIp = '0.0.0.0', c => c.HostConfig.PortBindings['5432/tcp'].push({ HostIp: '::', HostPort: '55436' })]) {
    const c = container(); mutate(c); assert.throws(() => assertAiContainer(c));
  }
});

test('accepts the configured replacement port only for the same guarded local AI container', () => {
  const c = container();
  c.HostConfig.PortBindings['5432/tcp'][0].HostPort = '45436';
  assert.doesNotThrow(() => assertAiContainer(c, '45436'));
  assert.throws(() => assertAiContainer(c, '55436'));
  assert.throws(() => assertAiContainer(c, '5432'));
  assert.throws(() => assertAiContainer(c, '45437'));
  c.HostConfig.PortBindings['5432/tcp'][0].HostIp = '0.0.0.0';
  assert.throws(() => assertAiContainer(c, '45436'));
});
function harness(failingStage) {
  const calls = [];
  const io = { config, stage: '', ready() { calls.push('ready'); } };
  for (const name of ['buildBackend', 'loadConfig', 'ensurePorts', 'ensurePostgres', 'ensureAiContainer', 'verifyAi', 'startBackend', 'waitForApi', 'startFrontend', 'waitForProxy', 'stopChildren']) {
    io[name] = async () => { calls.push(name); if (name === failingStage) throw new Error('technical failure'); return name === 'loadConfig' ? config : undefined; };
  }
  return { io, calls };
}
test('announces ready only after real API and frontend proxy readiness steps', async () => {
  const { io, calls } = harness();
  await launchDevelopment(io);
  assert.deepEqual(calls, ['buildBackend', 'loadConfig', 'ensurePorts', 'ensurePostgres', 'ensureAiContainer', 'verifyAi', 'startBackend', 'waitForApi', 'startFrontend', 'waitForProxy', 'ready']);
});
for (const stage of ['ensurePorts', 'ensurePostgres', 'ensureAiContainer', 'verifyAi', 'waitForApi', 'waitForProxy']) {
  test(`failure at ${stage} stops own processes and never reports ready`, async () => {
    const { io, calls } = harness(stage);
    await assert.rejects(launchDevelopment(io), /technical failure/);
    assert.equal(calls.at(-1), 'stopChildren');
    assert.equal(calls.includes('ready'), false);
    if (['ensurePorts', 'ensurePostgres', 'ensureAiContainer', 'verifyAi'].includes(stage)) assert.equal(calls.includes('startBackend'), false);
    if (stage === 'waitForApi') assert.equal(calls.includes('startFrontend'), false);
    assert.equal(io.stage, stage);
  });
}
