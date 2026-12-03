// G21.36 (#592), review finding [key: windows-regressions-skipped-in-ci]:
// the required windows-portable job must run the android-build suite.
// Removing that step, or leaving it only as a comment, turns
// tools/ci/check-required-checks.mjs red. The guard reads the workflow
// from the process cwd, so the negative case is a copy of the files it
// opens, with the step line deleted.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const workflowRel = '.github/workflows/required-checks.yml';
const stepLine = 'run: node --test "tools/android-build/*.test.mjs"';

function copyGuardInputs(dir) {
  fs.cpSync(path.join(repo, '.github/workflows'), path.join(dir, '.github/workflows'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tools/ci'), { recursive: true });
  for (const rel of ['package.json', 'AGENTS.md', 'tools/ci/fetch-gitleaks.mjs', 'tools/ci/check-required-checks.mjs', 'tools/ci/yaml-parser.mjs']) {
    fs.copyFileSync(path.join(repo, rel), path.join(dir, rel));
  }
}

test('required guard has no npm registry installation', () => {
  const workflow = fs.readFileSync(path.join(repo, '.github/workflows/guard-required-checks.yml'), 'utf8');
  assert.doesNotMatch(workflow, /npm\s+(?:ci|install)/);
});

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kudy-android-ci-guard-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  copyGuardInputs(dir);
  return dir;
}

function runGuard(cwd) {
  return spawnSync(process.execPath, ['tools/ci/check-required-checks.mjs'], { cwd, encoding: 'utf8' });
}

function readWorkflow(file) {
  return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

function windowsJob(text) {
  const start = text.indexOf('\n  windows-portable:');
  const end = text.indexOf('\n  lint:');
  return start >= 0 && end > start ? text.slice(start, end) : '';
}

test('the android-build suite step sits in the windows-portable job', () => {
  const text = fs.readFileSync(path.join(repo, workflowRel), 'utf8');
  assert.match(windowsJob(text), /runs-on:\s*windows-latest/);
  assert.match(windowsJob(text), /run:\s*node --test "tools\/android-build\/\*\.test\.mjs"/);
  assert.equal(windowsJob(text).includes(stepLine), true);
});

test('a copy of the guard inputs stays green while the Windows android-build step is present', (t) => {
  const result = runGuard(fixture(t));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('removing the windows android-build step turns the required-checks guard red', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, workflowRel);
  const original = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const removed = original.replace(`\n        ${stepLine}\n`, '\n');
  assert.notEqual(removed, original);
  fs.writeFileSync(file, removed);
  const result = runGuard(dir);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /windows-portable job does not run `node --test "tools\/android-build\/\*\.test\.mjs"`/
  );
});

test('a commented-out windows android-build step does not satisfy the guard', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, workflowRel);
  const original = fs.readFileSync(file, 'utf8');
  const commented = original.replace(stepLine, `# ${stepLine}`);
  assert.notEqual(commented, original);
  fs.writeFileSync(file, commented);
  const result = runGuard(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Windows-only android-build regressions are skipped in CI/);
});

const portableSuiteStep = 'run: node --test --experimental-strip-types --experimental-test-module-mocks tools/ci/adapter-revert-guard.test.mjs tools/ci/windows-android-build-guard.test.mjs tools/i18n/check-messages.test.mjs tools/i18n/generate-messages.test.mjs web/lib/content/attribution-guard.test.ts web/lib/content/exported-language.test.ts';
const portableFailure = /G20\.37: windows-portable does not execute all six portable regression suites/;

function changePortableStep(t, change) {
  const dir = fixture(t);
  const file = path.join(dir, workflowRel);
  const original = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const line = `\n        ${portableSuiteStep}\n`;
  assert.ok(original.includes(line), 'test fixture includes the full Windows portable command');
  const mutated = change(original, line);
  assert.notEqual(mutated, original);
  fs.writeFileSync(file, mutated);
  return runGuard(dir);
}

test('G20.37: six portable suites and installs pass the independent workflow guard', (t) => {
  const result = runGuard(fixture(t));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('G20.37: deleting the Windows six-suite step fails the independent guard', (t) => {
  const result = changePortableStep(t, (original, line) => original.replace(line, '\n'));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, portableFailure);
});

test('G20.37: a commented-out six-suite step does not count', (t) => {
  const result = changePortableStep(t, (original) => original.replace(portableSuiteStep, `# ${portableSuiteStep}`));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, portableFailure);
});

test('G20.37: a real six-suite step in another job does not count', (t) => {
  const result = changePortableStep(t, (original, line) =>
    original.replace(line, '\n').replace(
      '      - name: typecheck (root + services)',
      `      - name: six portable suites (wrong job)\n        ${portableSuiteStep}\n      - name: typecheck (root + services)`,
    ));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, portableFailure);
});

test('G20.37: a mention in a comment does not count', (t) => {
  const result = changePortableStep(t, (original, line) =>
    original.replace(line, `\n      # ${portableSuiteStep}\n`));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, portableFailure);
});

test('G20.37: omitting any affected suite fails the independent guard', (t) => {
  const result = changePortableStep(t, (original) =>
    original.replace(' web/lib/content/exported-language.test.ts', ''));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, portableFailure);
});

test('G20.37: a CRLF checkout with both installs remains valid', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, workflowRel);
  const original = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  fs.writeFileSync(file, original.replace(/\n/g, '\r\n'));
  const result = runGuard(dir);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('G20.37: removing the root npm ci step fails the independent guard', (t) => {
  const result = changePortableStep(t, (original) =>
    original.replace('      - name: install (root for portable suites)\n        run: npm ci\n', ''));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /G20\.37: windows-portable misses root npm ci/);
});

test('G20.37: removing the web npm ci step fails the independent guard', (t) => {
  const result = changePortableStep(t, (original) =>
    original.replace('      - name: install (web for portable suites)\n        run: npm ci\n        working-directory: web\n', ''));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /G20\.37: windows-portable misses web npm ci/);
});

test('removing the PR body workflow turns the independent guard red', (t) => {
  const dir = fixture(t);
  fs.unlinkSync(path.join(dir, '.github/workflows/pr-body-check.yml'));
  const result = runGuard(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pr-body-check workflow is missing/);
});

test('commented out PR gate cannot satisfy the independent guard', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, '.github/workflows/pr-body-check.yml');
  const original = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, original.replace('run: node tools/ci/pr-body-check.mjs', 'run: echo bypassed\n        # run: node tools/ci/pr-body-check.mjs'));
  const result = runGuard(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pr-body-check workflow/);
});

test('PR gate must receive base and head environment arguments', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, '.github/workflows/pr-body-check.yml');
  const original = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, original.replace('"$PR_BASE" "$PR_HEAD"', '"$PR_HEAD" "$PR_HEAD"'));
  const result = runGuard(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pr-body-check workflow/);
});

for (const [label, mutate] of [
  ['job if', (s) => s.replace('    runs-on: ubuntu-latest', '    if: ${{ false }}\n    runs-on: ubuntu-latest')],
  ['step if', (s) => s.replace('      - name: Check PR body and diff', '      - name: Check PR body and diff\n        if: ${{ false }}')],
  ['checkout if', (s) => s.replace('        with:\n', '        if: ${{ false }}\n        with:\n')],
  ['job continue-on-error', (s) => s.replace('    runs-on:', '    continue-on-error: true\n    runs-on:')],
  ['step continue-on-error', (s) => s.replace('      - name: Check PR body and diff', '      - name: Check PR body and diff\n        continue-on-error: true')],
  ['needs', (s) => s.replace('    runs-on:', '    needs: other\n    runs-on:')],
  ['matrix', (s) => s.replace('    runs-on:', '    strategy:\n      matrix:\n        node: [22, 24]\n    runs-on:')],
  ['filtered trigger', (s) => s.replace('    types:', '    paths: [src/**]\n    types:')],
  ['duplicate job key', (s) => s.replace('    runs-on:', '    if: false\n    if: true\n    runs-on:')],
  ['broken YAML', (s) => s + '\ninvalid: [\n'],
  ['moved env', (s) => s.replace('          PR_HEAD:', '          OTHER_HEAD:')],
]) {
  test(`PR workflow rejects ${label}`, (t) => {
    const dir = fixture(t);
    const file = path.join(dir, '.github/workflows/pr-body-check.yml');
    const original = readWorkflow(file);
    const changed = mutate(original);
    assert.notEqual(changed, original);
    fs.writeFileSync(file, changed);
    const result = runGuard(dir);
    assert.notEqual(result.status, 0, `${label} must fail closed`);
    assert.match(result.stderr, /pr-body-check workflow/);
  });
}

test('PR workflow permits equivalent YAML formatting and comments', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, '.github/workflows/pr-body-check.yml');
  const original = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, original.replace('types: [opened, edited, synchronize]', 'types:\n      - opened\n      - edited\n      - synchronize # same events'));
  const result = runGuard(dir);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('PR workflow rejects a disabled checkout from a CRLF fixture', (t) => {
  const dir = fixture(t);
  const file = path.join(dir, '.github/workflows/pr-body-check.yml');
  fs.writeFileSync(file, readWorkflow(file).replace(/\n/g, '\r\n'));
  const original = readWorkflow(file);
  const changed = original.replace('        with:\n', '        if: ${{ false }}\n        with:\n');
  assert.notEqual(changed, original);
  fs.writeFileSync(file, changed);
  const result = runGuard(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /pr-body-check workflow/);
});

test('required guard runs PR body checks on PR edits but skips them on main pushes', async () => {
  const { parse } = await import('yaml');
  const workflow = parse(fs.readFileSync(path.join(repo, '.github/workflows/guard-required-checks.yml'), 'utf8'));
  assert.deepEqual(workflow.on.pull_request.types, ['opened', 'edited', 'synchronize', 'reopened']);
  const steps = workflow.jobs.guard.steps;
  assert.equal(steps[0].with['fetch-depth'], 0);
  assert.equal(steps[0].with['persist-credentials'], false);
  const step = steps.find((item) => item.name === 'Check pull request body');
  assert.equal(step.if, "github.event_name == 'pull_request'");
  assert.equal(step.env.PR_BODY, '${{ github.event.pull_request.body }}');
  assert.equal(step.env.PR_BASE, '${{ github.event.pull_request.base.sha }}');
  assert.equal(step.env.PR_HEAD, '${{ github.event.pull_request.head.sha }}');
  assert.equal(step.run, 'node tools/ci/pr-body-check.mjs "$PR_BASE" "$PR_HEAD"');
});
