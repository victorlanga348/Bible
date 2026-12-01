const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const assert = require('node:assert/strict');
const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execute = promisify(execFile);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function startupFailureMessage(stage, error) {
  let cause = '';
  if (stage === 'ensureAiContainer' && /ports are not available|forbidden by its access permissions/.test(error.stderr ?? '')) {
    cause = ' A porta local do índice está indisponível ou reservada pelo Windows.';
  } else if (error.code === 'EADDRINUSE') {
    cause = ' Uma porta da aplicação está ocupada por outro processo.';
  } else if (error.killed) {
    cause = ' Um comando de serviço excedeu o tempo limite.';
  }
  return `Arranque interrompido na etapa ${stage}.${cause} Consulta docs/operations/DEV_STARTUP.md; não alteres passwords nem bases por tentativa.`;
}

function observeCompilation(child, onRecompile, output = chunk => process.stdout.write(chunk)) {
  return new Promise((resolve, reject) => {
    let initial = true, pending = '';
    child.stdout.on('data', chunk => {
      output(chunk);
      pending += chunk.toString();
      const lines = pending.split('\n');
      pending = lines.pop();
      for (const line of lines) {
        const result = /\bFound (\d+) errors?\. Watching for file changes\./.exec(line);
        if (!result) continue;
        if (initial) {
          initial = false;
          if (Number(result[1]) === 0) resolve();
          else reject(new Error('Build failed'));
        } else if (Number(result[1]) === 0) onRecompile();
      }
    });
    child.once('error', reject);
    child.once('exit', () => reject(new Error('Compiler stopped before readiness')));
  });
}

function findDockerDesktop(env = process.env, exists = fs.existsSync) {
  const candidates = [
    env.ProgramFiles && path.join(env.ProgramFiles, 'Docker', 'Docker', 'Docker Desktop.exe'),
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Programs', 'DockerDesktop', 'Docker Desktop.exe'),
  ];
  return candidates.find(file => file && exists(file));
}

function assertDevelopmentConfig(config) {
  const target = new URL(config.databaseUrl);
  assert.equal(config.environment, 'development');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(target.hostname));
  assert.equal(target.port || '5432', '5432');
  assert.equal(target.pathname, '/bible_db');
  assert.ok(config.jwtSecret && config.googleClientId && config.aiHome && config.aiDatabaseUrl);
  assert.notEqual(config.port, 5173);
}
function assertAiContainer(container, port = '55436') {
  assert.ok(['45436', '55436'].includes(port));
  assert.equal(container.Name, '/biblia-ai-index-development');
  assert.equal(container.Config.Labels['com.biblia.owner'], 'ai-assistant');
  assert.equal(container.Config.Labels['com.biblia.target'], 'development-index');
  assert.ok(container.Config.Env.includes('POSTGRES_DB=bible_ai'));
  assert.ok(container.Config.Env.includes('POSTGRES_USER=bible_ai_owner'));
  assert.deepEqual(container.HostConfig.PortBindings, { '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: port }] });
}
async function launchDevelopment(io) {
  try {
    for (const stage of ['buildBackend', 'loadConfig', 'ensurePorts', 'ensurePostgres', 'ensureAiContainer', 'verifyAi', 'startBackend', 'waitForApi', 'startFrontend', 'waitForProxy']) {
      io.stage = stage;
      await io[stage]();
      if (stage === 'loadConfig') assertDevelopmentConfig(io.config);
    }
    io.ready();
  } catch (error) { await io.stopChildren(); throw error; }
}

function createRuntime(root) {
  const backend = path.join(root, 'backend'), frontend = path.join(root, 'frontend');
  const children = new Set(), intentional = new WeakSet();
  let stopping = false, api, restart = Promise.resolve();
  const io = { stage: 'buildBackend' };
  const command = (file, args, timeout = 10000) => execute(file, args, { windowsHide: true, timeout, maxBuffer: 1024 * 1024 });
  async function stopChild(child) {
    if (child.exitCode !== null || child.signalCode !== null) return;
    intentional.add(child);
    await new Promise(resolve => {
      const timer = setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 5000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
      child.kill();
    });
  }
  io.stopChildren = async () => {
    stopping = true;
    await Promise.all([...children].map(stopChild));
  };
  function start(args, cwd, env = process.env, stdio = 'inherit') {
    const child = spawn(process.execPath, args, { cwd, env, windowsHide: true, stdio });
    children.add(child);
    child.on('error', () => { console.error('Falha ao iniciar um processo da aplicação.'); void io.stopChildren(); process.exitCode = 1; });
    child.on('exit', code => {
      children.delete(child);
      if (!stopping && !intentional.has(child)) {
        console.error(`Um processo da aplicação terminou (${code ?? 'sinal'}).`);
        void io.stopChildren(); process.exitCode = 1;
      }
    });
    return child;
  }
  async function waitUntil(check, timeout) {
    const deadline = Date.now() + timeout;
    do { if (stopping) throw new Error('Stopped'); if (await check()) return; await pause(1000); } while (Date.now() < deadline);
    throw new Error('Readiness timeout');
  }
  async function healthy(url) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(3000) }); const body = await r.json(); return r.ok && body.status === 'ok' && body.database === 'up'; } catch { return false; }
  }
  io.buildBackend = async () => {
    console.log('A compilar o backend…');
    const child = start(['node_modules/typescript/bin/tsc', '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput', '--pretty', 'false', '--locale', 'en', '--noEmitOnError'], backend, process.env, ['ignore', 'pipe', 'inherit']);
    await observeCompilation(child, () => {
      if (!api || stopping) return;
      restart = restart.then(async () => {
        if (stopping) return;
        await stopChild(api);
        if (!stopping) io.startBackend();
      });
      restart.catch(() => { console.error('Falha ao reiniciar a API após compilação.'); void io.stopChildren(); process.exitCode = 1; });
    });
  };
  io.loadConfig = () => {
    process.chdir(backend);
    const envFile = path.join(backend, '.env');
    if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
    io.config = require(path.join(backend, 'dist/config/runtime-config.js')).parseRuntimeConfig(process.env);
  };
  io.ensurePorts = async () => {
    for (const port of [io.config.port, 5173]) {
      const server = net.createServer();
      await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
      await new Promise(resolve => server.close(resolve));
    }
  };
  io.ensurePostgres = async () => {
    console.log('A verificar PostgreSQL local…');
    const { Client } = require(path.join(backend, 'node_modules/pg'));
    const probe = async () => {
      const client = new Client({ connectionString: io.config.databaseUrl, connectionTimeoutMillis: 2000, query_timeout: 3000 });
      try { await client.connect(); const { rows } = await client.query('SELECT current_database() AS name'); assert.equal(rows[0].name, 'bible_db'); } finally { await client.end(); }
    };
    try { await probe(); }
    catch (error) {
      if (process.platform !== 'win32' || !(error.code === 'ECONNREFUSED' || error.errors?.some(item => item.code === 'ECONNREFUSED'))) throw error;
      await command('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "Start-Service -Name 'postgresql-x64-16' -ErrorAction Stop"]);
      await waitUntil(async () => { try { await probe(); return true; } catch { return false; } }, 30000);
    }
  };
  io.ensureAiContainer = async () => {
    console.log('A verificar o índice de IA local…');
    const engineReady = async () => { try { await command('docker', ['info', '--format', '{{.ServerVersion}}']); return true; } catch { return false; } };
    if (!await engineReady()) {
      const desktop = findDockerDesktop();
      assert.ok(process.platform === 'win32' && desktop);
      const desktopLiteral = desktop.replace(/'/g, "''");
      await command('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Start-Process -FilePath '${desktopLiteral}' -WindowStyle Hidden`]);
      await waitUntil(engineReady, 180000);
    }
    const { stdout } = await command('docker', ['inspect', 'biblia-ai-index-development']);
    const [container] = JSON.parse(stdout);
    assertAiContainer(container, new URL(io.config.aiDatabaseUrl).port);
    if (!container.State.Running) await command('docker', ['start', 'biblia-ai-index-development'], 120000);
  };
  io.verifyAi = async () => {
    console.log('A verificar os artefactos e o índice admitidos de IA (sem inferência)…');
    const from = file => require(path.join(backend, 'dist/modules/ai-assistant/infrastructure', file));
    const { readPinnedRuntimeProfile, VerifiedRuntimeArtifacts } = from('runtime-artifacts.js');
    const profile = await readPinnedRuntimeProfile('admissions/local-extractive-v1.json');
    const artifacts = new VerifiedRuntimeArtifacts(profile, io.config.aiHome);
    await artifacts.verify('generation'); await artifacts.verify('embedding');
    const policy = await from('source-policy.js').readAiSourcePolicy({ manifest: 'admissions/josephus-antiquities-pg2848-en-local-ai-v1/manifest.json', excerpts: 'admissions/josephus-antiquities-pg2848-en-local-ai-v1/excerpts.json' }, 'local-ai');
    const database = new (from('index-database.js').AiIndexDatabase)(io.config.aiDatabaseUrl);
    try {
      const index = new (from('prisma-vector-index.js').PrismaVectorIndex)(database);
      await waitUntil(() => index.readiness(policy.indexProfile).catch(() => false), 30000);
    } finally { await database.onModuleDestroy(); }
  };
  io.startBackend = () => { api = start(['--env-file-if-exists=.env', 'scripts/start.cjs'], backend); };
  io.waitForApi = () => waitUntil(() => healthy(`http://127.0.0.1:${io.config.port}/health/ready`), 60000);
  io.startFrontend = () => { start(['node_modules/vite/bin/vite.js'], frontend, { ...process.env, BIBLE_API_PROXY_TARGET: `http://127.0.0.1:${io.config.port}` }); };
  io.waitForProxy = () => waitUntil(() => healthy('http://127.0.0.1:5173/api/health/ready'), 60000);
  io.ready = () => console.log('\nBíblia App pronta: http://127.0.0.1:5173\nAPI, PostgreSQL, Google e IA local configurados. Login Google pessoal requer o teu consentimento.\nFrontend com HMR; backend recompila/reinicia automaticamente. Ctrl+C encerra só esta aplicação.\n');
  return io;
}

if (require.main === module) {
  const io = createRuntime(path.resolve(__dirname, '..'));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void io.stopChildren().then(() => { process.exitCode = 0; }); });
  launchDevelopment(io).catch(error => {
    console.error(startupFailureMessage(io.stage, error));
    process.exitCode = 1;
  });
}
module.exports = { launchDevelopment, assertDevelopmentConfig, assertAiContainer, findDockerDesktop, observeCompilation, startupFailureMessage };
