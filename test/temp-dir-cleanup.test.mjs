// Guard for issue #640: the suites below leave no directory in the OS temp
// directory. The helper and the collector testkit are driven in a child process
// whose temp directory is private, so parallel suites cannot skew the count.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL, fileURLToPath } from 'node:url';

import { tempDir } from '../tools/testing/temp-dir.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const moduleUrl = (file) => JSON.stringify(pathToFileURL(path.join(repoRoot, file)).href);

const SUITE_FILES = [
  'tools/arch/arch-check.test.mjs',
  'tools/build-bundle/build-bundle.test.mjs',
  'tools/build-bundle/leak-parity.test.mjs',
  'tools/collector/testkit.mjs',
  'tools/docs-ledger/ledger.test.mjs',
  'tools/e2e-android/visual-a11y.test.mjs',
  'tools/e2e-android/visual-check.test.mjs',
  'tools/validate/author-template.test.mjs',
  'tools/validate/authoring.test.mjs',
  'tools/validate/verify-audio.test.mjs',
];

function runIsolated(source) {
  const scratch = tempDir('kudy-tempguard-');
  const result = spawnSync(
    process.execPath,
    ['--experimental-strip-types', '--input-type=module', '-e', source],
    { env: { ...process.env, TMPDIR: scratch, TEMP: scratch, TMP: scratch }, encoding: 'utf8' }
  );
  return { ...result, left: fs.readdirSync(scratch) };
}

const createAndFill = `
  import fs from 'node:fs';
  import { tempDir } from ${moduleUrl('tools/testing/temp-dir.mjs')};
  const dir = tempDir('kudy-probe-');
  fs.writeFileSync(dir + '/file', 'x');
  console.log(fs.existsSync(dir + '/file'));
`;

test('a process that used tempDir leaves its temp directory empty', () => {
  const run = runIsolated(createAndFill);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), 'true');
  assert.deepEqual(run.left, []);
});

test('a process that dies on an error still removes its directories', () => {
  const run = runIsolated(`${createAndFill}\nthrow new Error('boom');`);
  assert.equal(run.status, 1);
  assert.equal(run.stdout.trim(), 'true');
  assert.deepEqual(run.left, []);
});

test('the collector testkit closes a store left open before removing its directory', () => {
  // isOpen is read inside rmSync, at the moment of removal: Linux would delete an
  // open file without complaint, so a close that runs later must fail here.
  const run = runIsolated(`
    import fs from 'node:fs';
    import { makeTempDir } from ${moduleUrl('tools/collector/testkit.mjs')};
    import { openStore } from ${moduleUrl('tools/collector/store.mjs')};
    const db = openStore(makeTempDir() + '/db.sqlite');
    const { rmSync } = fs;
    fs.rmSync = (...args) => {
      console.log('open=' + db.isOpen);
      return rmSync(...args);
    };
  `);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), 'open=false');
  assert.deepEqual(run.left, []);
});

for (const file of SUITE_FILES) {
  test(`${file} makes its directories through tools/testing/temp-dir.mjs`, () => {
    const source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    assert.match(source, /from '\.\.\/testing\/temp-dir\.mjs'/);
    assert.doesNotMatch(source, /mkdtemp/);
  });
}
