// Scratch directories for node:test suites (issue #640). Every directory is
// removed when the test process exits, so a suite leaves nothing in the OS temp
// directory whether its tests pass or fail. node --test runs each file in its own
// process, so the exit hook is per suite.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const created = [];

process.on('exit', () => {
  for (const dir of created) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
});

export function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), prefix));
  created.push(dir);
  return dir;
}
