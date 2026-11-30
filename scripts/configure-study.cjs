const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

async function saveStudyKey(directory, key) {
  if (!path.isAbsolute(directory) || typeof key !== 'string' || !/^[A-Za-z0-9_-]{32,512}$/.test(key)) throw new Error('Chave ou diretório inválido; nada foi gravado.');
  const folder = path.resolve(directory);
  await fs.mkdir(folder, { recursive: true, mode: 0o700 });
  const target = path.join(folder, 'openrouter.key');
  const handle = await fs.open(target, 'wx', 0o600); // Never overwrite an existing secret.
  let saved = false;
  try {
    if (process.platform === 'win32') {
      const options = { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] };
      const identity = execFileSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], options);
      const sid = identity.match(/S-1-\d+(?:-\d+)+/)?.[0];
      if (!sid) throw new Error('Não foi possível proteger o ficheiro.');
      // Only the current user's SID receives access, before secret bytes are written.
      execFileSync('icacls.exe', [target, '/inheritance:r', '/grant:r', `*${sid}:(F)`], options);
    }
    await handle.writeFile(key, 'utf8');
    await handle.sync();
    saved = true;
    return target;
  } finally {
    await handle.close();
    if (!saved && path.dirname(target) === folder) await fs.unlink(target).catch(() => {});
  }
}

function readHiddenKey(input = process.stdin, output = process.stdout) {
  if (!input.isTTY || typeof input.setRawMode !== 'function') return Promise.reject(new Error('Executa este comando num terminal interativo.'));
  output.write('Cola a chave OpenRouter e prime Enter (entrada oculta): ');
  return new Promise((resolve, reject) => {
    let key = '';
    const wasRaw = Boolean(input.isRaw);
    const cancel = () => { const error = new Error('Processo cancelado.'); error.code = 'USER_CANCELLED'; return error; };
    const finish = error => {
      input.removeListener('data', onData); input.removeListener('end', onEnd);
      input.setRawMode(wasRaw); input.pause(); output.write('\n');
      if (error) reject(error); else resolve(key);
      key = '';
    };
    function onEnd() { finish(cancel()); }
    function onData(chunk) {
      const text = chunk.toString('utf8').replace(/\x1b\[[0-9;?]*[A-Za-z~]/g, '');
      for (const character of text) {
        if (character === '\u0003' || character === '\u0004') { finish(cancel()); return; }
        if (character === '\r' || character === '\n') { finish(); return; }
        if (character === '\u007f' || character === '\b') key = key.slice(0, -1);
        else key += character;
        if (key.length > 1024) { finish(new Error('Entrada demasiado longa; nada foi gravado.')); return; }
      }
    }
    input.setRawMode(true); input.on('data', onData); input.once('end', onEnd); input.resume();
  });
}

async function main() {
  if (process.argv.length > 2) throw new Error('Não passes a chave como argumento.');
  if (!process.env.LOCALAPPDATA) throw new Error('Diretório privado do Windows indisponível.');
  const directory = path.join(process.env.LOCALAPPDATA, 'BibleAI');
  const target = path.join(directory, 'openrouter.key');
  try { await fs.access(target); console.log('Já existe uma chave; foi preservada.'); return; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const key = await readHiddenKey();
  await saveStudyKey(directory, key);
  console.log('Chave guardada com permissões privadas. Volta à aplicação e tenta gerar o estudo.');
}

module.exports = { saveStudyKey, readHiddenKey };
if (require.main === module) main().catch(error => {
  console.error(error.code === 'USER_CANCELLED' ? 'Processo cancelado.' : error.code === 'EEXIST' ? 'Já existe uma chave; foi preservada.' : 'Não foi possível configurar a chave. Confirma a entrada e as permissões do diretório privado.');
  process.exitCode = error.code === 'USER_CANCELLED' ? 130 : 1;
});
