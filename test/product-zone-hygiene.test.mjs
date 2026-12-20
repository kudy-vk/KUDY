import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { ROOT, BASELINE, trackedPaths, demoFiles, findFuture, scanFuture, parseBaseline, resolveCeiling, baselineViolations, baselineGrowth, previousBaseline } from './issue-citations.mjs';

const token = number => '#' + number;

test('product zones have no demo or sample-controller source files', () => {
  assert.deepEqual(demoFiles(trackedPaths()), []);
});

test('demo guard names a new product example and accepts a documentation demo', () => {
  assert.deepEqual(demoFiles(['services/download/demo-new.ts', 'components/nested/demo-example.tsx', 'controllers/sampleController.ts', 'docs/demos/code/demo-new.ts', 'tools/demo/example.mjs']), ['services/download/demo-new.ts', 'components/nested/demo-example.tsx', 'controllers/sampleController.ts']);
});

test('future citations cannot exceed the verified ceiling except for existing baseline occurrences', () => {
  const baseline = parseBaseline(fs.readFileSync(path.join(ROOT, BASELINE), 'utf8'));
  if (process.env.GITHUB_ACTIONS === 'true') assert.ok(process.env.KUDY_MAX_ISSUE_NUMBER, 'CI must resolve the live issue ceiling');
  const ceiling = resolveCeiling(baseline.maxIssueNumber, process.env.KUDY_MAX_ISSUE_NUMBER);
  const hits = scanFuture(ceiling);
  assert.deepEqual(baselineViolations(hits, baseline.entries, ceiling), []);
  const previous = previousBaseline();
  if (previous !== null) assert.deepEqual(baselineGrowth(baseline.entries, previous.entries), []);
});

test('future finder distinguishes issue citations from existing numbers and hex colours', () => {
  const text = '// issue ' + token(800) + '\nconst colour = "' + token(999) + '";\n// PR ' + token(123456) + '\n// issue ' + token(599) + '\nconst value = "#999abc";\n';
  assert.deepEqual(findFuture(text, 599, 'app/probe.ts'), [
    { file: 'app/probe.ts', line: 1, number: '800' },
    { file: 'app/probe.ts', line: 3, number: '123456' },
  ]);
  assert.deepEqual(findFuture('See ' + token(800), 800, 'docs/probe.md'), []);
  assert.equal(findFuture('See ' + token(801), 800, 'docs/probe.md').length, 1);
});

test('quoted inline comment citations are not mistaken for colours', () => {
  const issue = token(999999);
  const colour = token(999);
  const lines = [
    'const x = 1; // issue "' + issue + '"',
    "const y = 2; /* issue '" + issue + "' */",
    'const url = "https://example.test"; const c = "' + colour + '";',
    'const c = "' + colour + '"; // issue "' + issue + '"',
    'const c = "' + colour + '"; /* note */ const d = "' + colour + '";',
  ];
  assert.deepEqual(findFuture(lines.join('\n'), 602, 'app/probe.ts').map(hit => [hit.line, hit.number]), [[1, '999999'], [2, '999999'], [4, '999999']]);
});

test('future scanner rejects citations in both tracked YAML formats', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kudy-issue-yaml-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: root });
    fs.mkdirSync(path.join(root, '.github', 'workflows'), { recursive: true });
    const files = ['.github/workflows/probe.yml', 'probe.yaml'];
    for (const file of files) {
      fs.writeFileSync(path.join(root, file), 'name: probe # issue "' + token(999999) + '"\ncolour: "' + token(999) + '"\n');
    }
    execFileSync('git', ['add', '--', ...files], { cwd: root });
    const hits = scanFuture(602, root);
    assert.deepEqual(hits, files.map(file => ({file, line: 1, number: '999999'})));
    assert.equal(baselineViolations(hits, {}, 602).length, 2);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('future baseline detects new, repeated, moved and removed citations', () => {
  const entries = {'app/old.ts': {'800': 1}};
  const legacy = {file: 'app/old.ts', line: 1, number: '800'};
  assert.deepEqual(baselineViolations([legacy], entries, 599), []);
  assert.match(baselineViolations([legacy, {...legacy, line: 2}], entries, 599)[0], /baseline allows 1/);
  assert.match(baselineViolations([legacy, {...legacy, file: 'app/new.ts'}], entries, 599)[0], /baseline allows 0/);
  assert.match(baselineViolations([], entries, 599)[0], /stale baseline/);
  assert.deepEqual(baselineViolations([], entries, 800), []);
  assert.match(baselineGrowth({'app/new.ts': {'800': 1}}, entries)[0], /baseline grew/);
  assert.deepEqual(baselineGrowth({}, entries), []);
});

test('invalid ceiling and malformed baseline fail closed', () => {
  assert.throws(() => resolveCeiling(599, 'garbage'), /invalid or stale/);
  assert.throws(() => resolveCeiling(599, '598'), /invalid or stale/);
  assert.throws(() => parseBaseline('{"maxIssueNumber":599,"entries":{"app/a.ts":{"800":0}}}'), /invalid/);
  assert.equal(resolveCeiling(599, '600'), 600);
});

test('a future citation says where the ceiling came from and why a local pass can be a CI failure (#635)', () => {
  // The hint names the source the run's own KUDY_MAX_ISSUE_NUMBER implies,
  // so the host's variable is pinned for the duration of the test.
  const previous = process.env.KUDY_MAX_ISSUE_NUMBER;
  try {
    delete process.env.KUDY_MAX_ISSUE_NUMBER;
    const hit = { file: 'docs/human-actions.md', line: 1, number: '634' };
    // A live ceiling (CI, ci:local, the caller's variable): the number does
    // not exist for the CI tests job either — issues and pull requests alike.
    const live = baselineViolations([hit], {}, 633, '633')[0];
    assert.match(live, /^docs\/human-actions\.md: issue #634 occurs 1 time\(s\); baseline allows 0/);
    assert.match(live, /above the issue ceiling 633 \(KUDY_MAX_ISSUE_NUMBER\)/);
    assert.match(live, /the CI tests job counts issues and pull requests, so with the ceiling it resolves this number does not exist yet and fails there too$/);
    // The offline snapshot: the number may exist — the snapshot lags behind.
    const snapshot = baselineViolations([hit], {}, 599)[0];
    assert.match(snapshot, /above the issue ceiling 599, the offline baseline snapshot/);
    assert.match(snapshot, /an existing issue or pull request can land above it — npm run ci:local resolves the newest number, or set KUDY_MAX_ISSUE_NUMBER$/);
    // The run's own variable decides when the caller passes none.
    process.env.KUDY_MAX_ISSUE_NUMBER = '633';
    assert.match(baselineViolations([hit], {}, 633)[0], /counts issues and pull requests/);
    delete process.env.KUDY_MAX_ISSUE_NUMBER;
    // A stale baseline entry is not a future citation — no ceiling hint there.
    assert.doesNotMatch(baselineViolations([], {'app/old.ts': {'800': 1}}, 599)[0], /issue ceiling/);
  } finally {
    if (previous === undefined) delete process.env.KUDY_MAX_ISSUE_NUMBER;
    else process.env.KUDY_MAX_ISSUE_NUMBER = previous;
  }
});

test('the citation-above-ci-ceiling finding is retained in must-flag review rules', () => {
  const mustFlag = fs.readFileSync(path.join(ROOT, 'docs/review-must-flag.md'), 'utf8');
  assert.match(mustFlag, /- key: citation-above-ci-ceiling\b/u);
  // The entry follows the workflow: the tests job reads pull requests too.
  // One living zone, compared with its line breaks collapsed.
  const entry = mustFlag.slice(mustFlag.indexOf('- key: citation-above-ci-ceiling')).split('\n- key: ')[0].replace(/\s+/g, ' ');
  assert.match(entry, /права `pull-requests: read` у `\.github\/workflows\/required-checks\.yml`/u);
  assert.match(entry, /чытае спіс issues і pull request'аў, таму мяжа ў CI — найноўшы нумар у рэпазітарыі/u);
  assert.doesNotMatch(entry, /чытае толькі issues/u, 'the entry still describes the tests job as issues-only');
});
