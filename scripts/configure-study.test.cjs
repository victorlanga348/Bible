const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { PassThrough } = require('node:stream');
const { saveStudyKey, readHiddenKey } = require('./configure-study.cjs');

test('configure-study CLI helper unit tests', async (t) => {
  const tmpRoot = path.resolve(os.tmpdir());

  await t.test('saveStudyKey writes openrouter.key into temp directory with private permissions and refuses overwrite', async () => {
    const rawTempDir = fs.mkdtempSync(path.join(tmpRoot, 'bible-study-key-test-'));
    const tempDir = path.resolve(rawTempDir);
    assert.equal(tempDir.startsWith(tmpRoot), true, 'tempDir must resolve inside os.tmpdir()');

    try {
      const validKey = 'sk-or-v1-valid-ascii-key-without-whitespace-1234567890abcdef';
      const targetPath = await saveStudyKey(tempDir, validKey);

      assert.equal(targetPath, path.join(tempDir, 'openrouter.key'));
      assert.equal(fs.existsSync(targetPath), true);
      const readContent = fs.readFileSync(targetPath, 'utf8');
      assert.equal(readContent.trim(), validKey);

      // Verify permissions: on Windows, icacls check; on POSIX, mode 0o600
      if (process.platform === 'win32') {
        const icaclsOut = execFileSync('icacls.exe', [targetPath], { encoding: 'utf8' });
        // Must show inheritance disabled / only specific SID/user granted
        assert.match(icaclsOut, /:(F|\(F\))/);
      } else {
        const stats = fs.statSync(targetPath);
        assert.equal(stats.mode & 0o777, 0o600);
      }

      // Verify refuses overwrite
      await assert.rejects(
        async () => saveStudyKey(tempDir, validKey),
        /EEXIST|já existe|invalid/i
      );
    } finally {
      if (tempDir.startsWith(tmpRoot)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  });

  await t.test('saveStudyKey rejects invalid keys (too short, too long, non-ASCII or containing whitespace)', async () => {
    const rawTempDir = fs.mkdtempSync(path.join(tmpRoot, 'bible-study-key-invalid-'));
    const tempDir = path.resolve(rawTempDir);
    assert.equal(tempDir.startsWith(tmpRoot), true);

    try {
      // Too short (< 32 chars)
      await assert.rejects(async () => saveStudyKey(tempDir, 'short-key'));

      // Contains whitespace
      await assert.rejects(async () => saveStudyKey(tempDir, 'key with whitespace inside it that is invalid 1234567890'));

      // Non-ASCII
      await assert.rejects(async () => saveStudyKey(tempDir, 'chave-com-acentuação-não-ascii-1234567890abcdef'));
    } finally {
      if (tempDir.startsWith(tmpRoot)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  });

  await t.test('readHiddenKey resolves on Enter without echoing input to output and restores rawMode', async () => {
    const input = new PassThrough();
    input.isTTY = true;
    let rawModeState = false;
    input.setRawMode = (mode) => {
      rawModeState = Boolean(mode);
    };

    const output = new PassThrough();
    let echoedText = '';
    output.on('data', (chunk) => {
      echoedText += chunk.toString();
    });

    const keyPromise = readHiddenKey(input, output);
    assert.equal(rawModeState, true, 'setRawMode(true) must be called while reading');

    // Simulate typing ASCII key and pressing Enter (\r or \n)
    input.write('secret-openrouter-key-12345678901234567890\r');

    const resultKey = await keyPromise;
    assert.equal(resultKey, 'secret-openrouter-key-12345678901234567890');
    // Output should never echo the typed key
    assert.equal(echoedText.includes('secret-openrouter-key'), false);
    // RawMode must be restored
    assert.equal(rawModeState, false, 'rawMode must be restored to original state');
    assert.equal(input.listenerCount('data'), 0);
  });

  await t.test('readHiddenKey aborts on Ctrl+C and cleans up listeners and restores rawMode', async () => {
    const input = new PassThrough();
    input.isTTY = true;
    let rawModeState = false;
    input.setRawMode = (mode) => {
      rawModeState = Boolean(mode);
    };

    const output = new PassThrough();
    const keyPromise = readHiddenKey(input, output);
    assert.equal(rawModeState, true);

    // Send Ctrl+C (\u0003)
    input.write('\u0003');

    await assert.rejects(async () => keyPromise, /cancelado|USER_CANCELLED/i);
    assert.equal(rawModeState, false, 'rawMode must be restored on cancellation');
    assert.equal(input.listenerCount('data'), 0);
  });
});
