import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

const gate = resolve('tools/ci/pr-body-check.mjs');
function git(dir, ...args) {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
function fixture(t, changes) {
  const dir = mkdtempSync(join(tmpdir(), 'kudy-pr-gate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.name', 'Test');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  writeFileSync(join(dir, 'base.txt'), 'base\n');
  git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'base');
  const base = git(dir, 'rev-parse', 'HEAD');
  for (const [file, content] of Object.entries(changes)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  git(dir, 'add', '.'); git(dir, 'commit', '-qm', 'change');
  return { dir, base, head: git(dir, 'rev-parse', 'HEAD') };
}
function run(f, body) {
  return spawnSync(process.execPath, [gate, f.base, f.head], { cwd: f.dir, encoding: 'utf8', env: { ...process.env, PR_BODY: body } });
}
test('test changes require a nonempty Retest focus line', (t) => {
  const f = fixture(t, { 'src/widget.test.js': 'test\n' });
  assert.match(run(f, '').stderr, /Retest focus/);
  assert.equal(run(f, 'Retest focus: \n').status, 1);
  assert.equal(run(f, '- Retest focus: run widget tests').status, 0);
});
test('large diff requires an exception with a reason', (t) => {
  const f = fixture(t, { 'docs/large.md': 'line\n'.repeat(401) });
  assert.match(run(f, '').stderr, /PR size exception/);
  assert.equal(run(f, 'PR size exception: ').status, 1);
  assert.equal(run(f, 'PR size exception: one inseparable change').status, 0);
});
test('100 runtime lines need a changed demo', (t) => {
  const f = fixture(t, { 'app/change.ts': 'line\n'.repeat(100) });
  assert.match(run(f, '').stderr, /Showboat/);
  const proof = fixture(t, { 'app/change.ts': 'line\n'.repeat(100), 'docs/demos/proof.md': 'proof\n' });
  assert.equal(run(proof, '').status, 0);
});
test('three runtime files need a changed demo', (t) => {
  const f = fixture(t, { 'app/a.ts': 'a\n', 'app/b.ts': 'b\n', 'app/c.ts': 'c\n' });
  assert.equal(run(f, '').status, 1);
});
test('invalid git refs fail closed', (t) => {
  const f = fixture(t, { 'docs/readme.md': 'text\n' });
  f.head = 'missing';
  assert.notEqual(run(f, '').status, 0);
});

test('a deleted demo does not satisfy the proof requirement', (t) => {
  const f = fixture(t, { 'app/change.ts': 'line\n'.repeat(100) });
  git(f.dir, 'checkout', '-q', f.base);
  mkdirSync(join(f.dir, 'docs/demos'), { recursive: true });
  writeFileSync(join(f.dir, 'docs/demos/old.md'), 'old\n');
  git(f.dir, 'add', '.'); git(f.dir, 'commit', '-qm', 'old proof');
  f.base = git(f.dir, 'rev-parse', 'HEAD');
  rmSync(join(f.dir, 'docs/demos/old.md'));
  mkdirSync(join(f.dir, 'app'), { recursive: true });
  writeFileSync(join(f.dir, 'app/change.ts'), 'line\n'.repeat(100));
  git(f.dir, 'add', '-A'); git(f.dir, 'commit', '-qm', 'delete proof');
  f.head = git(f.dir, 'rev-parse', 'HEAD');
  assert.match(run(f, '').stderr, /Showboat/);
});
test('workflow passes the body through environment and runs for edits', async () => {
  const { readFileSync } = await import('node:fs');
  const workflow = readFileSync(resolve('.github/workflows/pr-body-check.yml'), 'utf8');
  assert.match(workflow, /types:\s*\[opened, edited, synchronize\]/);
  assert.match(workflow, /PR_BODY:\s*\$\{\{ github\.event\.pull_request\.body \}\}/);
  assert.match(workflow, /run: node tools\/ci\/pr-body-check\.mjs/);
  assert.doesNotMatch(workflow, /run:.*github\.event\.pull_request\.body/);
});

test('PR body is treated as data, including shell metacharacters', (t) => {
  const f = fixture(t, { 'src/widget.test.js': 'test\n' });
  const result = run(f, 'Retest focus: $(touch injected) `echo unexpected`');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: f.dir, encoding: 'utf8' }).stdout.trim(), '');
});

test('files in test directory require Retest focus', (t) => {
  const f = fixture(t, { 'test/gesture-handler-mock.ts': 'export {};\n' });
  assert.match(run(f, '').stderr, /Retest focus/);
  assert.equal(run(f, 'Retest focus: run gesture tests').status, 0);
});

for (const path of ['supabase/tests/feedback/test-support.ts', 'src/test/helpers.ts', 'src/__tests__/helpers.ts']) {
  test(`nested test support ${path} requires retest focus but is not runtime code`, (t) => {
    const f = fixture(t, { [path]: 'export {};\n'.repeat(100) });
    const rejected = run(f, '');
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /Retest focus/);
    assert.doesNotMatch(rejected.stderr, /Showboat/);
    assert.match(rejected.stdout, /runtime_files=0 runtime_lines=0/);
    const accepted = run(f, 'Retest focus: run nested test suite');
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.match(accepted.stdout, /runtime_files=0 runtime_lines=0/);
  });
}
