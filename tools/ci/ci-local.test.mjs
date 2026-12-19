// #132 criterion 1 — the drift guard over `ci:local`: the four fast workflow
// files are parsed fresh and every significant command of every job must be
// covered by an entry of tools/ci/ci-local.mjs, in the workflow's own job
// order. Adding, changing or reordering a CI check command without the
// matching ci:local entry turns this test red, so the local list cannot drift
// from CI (implementation-rules 1: the guard fails when the wiring reverts).
// The windows-portable job must stay listed as the skipped Windows-only job.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FAST_WORKFLOWS, WINDOWS_ONLY_SKIP, buildSteps, chromiumEnv, coverageFailures, dedupeStepResult, issueCeiling, jscpdVersion, liveIssueCeiling, newestIssueNumber, parseWorkflowJobs, runStep, significantCommands } from './ci-local.mjs';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readWorkflow = (name) => fs.readFileSync(path.join(root, '.github', 'workflows', name), 'utf8');
const parsed = FAST_WORKFLOWS.map((name) => [name, parseWorkflowJobs(readWorkflow(name))]);

test('every fast workflow step command is covered by ci:local, in workflow job order', () => {
  const failures = coverageFailures(parsed, buildSteps());
  assert.deepEqual(failures, [], failures.join('\n'));
});

test('revert: dropping a ci:local step leaves its workflow command uncovered', () => {
  const withoutTests = buildSteps().filter((step) => step.id !== 'tests');
  const failures = coverageFailures(parsed, withoutTests);
  assert.ok(
    failures.some((failure) => failure.includes('required-checks.yml/tests') && failure.includes('npm test')),
    failures.join('\n'),
  );
});

test('revert: a new workflow command that ci:local does not know fails the guard', () => {
  const mutated = parsed.map(([name, jobs]) => [
    name,
    name === 'guard-required-checks.yml'
      ? jobs.map((job) => (job.job === 'guard' ? { ...job, commands: [...job.commands, 'npm run new-gate'] } : job))
      : jobs,
  ]);
  const failures = coverageFailures(mutated, buildSteps());
  assert.ok(failures.some((failure) => failure.includes('npm run new-gate')), failures.join('\n'));
});

test('revert: reordering the workflow jobs fails the guard', () => {
  const mutated = parsed.map(([name, jobs]) => [
    name,
    name === 'required-checks.yml' ? [jobs[1], jobs[0], ...jobs.slice(2)] : jobs,
  ]);
  const failures = coverageFailures(mutated, buildSteps());
  assert.ok(failures.some((failure) => failure.includes('job order')), failures.join('\n'));
});

test('the Windows-only job is the only skipped one and still covers its commands', () => {
  const steps = buildSteps();
  const entry = steps.find((step) => step.job === 'windows-portable');
  assert.equal(entry.skip, WINDOWS_ONLY_SKIP);
  const jobs = parsed.find(([name]) => name === 'required-checks.yml')[1];
  const windowsJob = jobs.find((job) => job.job === 'windows-portable');
  assert.ok(windowsJob.runsOn.includes('windows-latest'), 'the job pinned by runs-on is the one skipped on Linux');
  for (const command of windowsJob.commands) {
    assert.ok(entry.ci.includes(command), `the skip entry must stand in for: ${command}`);
  }
  for (const step of steps) {
    if (step.job !== 'windows-portable') assert.equal(step.skip, undefined, `${step.id} must execute`);
  }
});

test('significantCommands keeps the check commands and drops the plumbing', () => {
  assert.deepEqual(
    significantCommands('set -euo pipefail\nexport KUDY_CHROMIUM="$(node -e x)"\ntest -x "$KUDY_CHROMIUM"\nnpm run e2e:web\n'),
    ['npm run e2e:web'],
  );
  assert.deepEqual(
    significantCommands('cmd=(npx --yes jscpd@5.1.2 --config "$CONFIG" --no-tips)\nexec "${cmd[@]}"\n'),
    ['npx --yes jscpd@5.1.2 --config "$CONFIG" --no-tips'],
  );
  assert.deepEqual(significantCommands('# run: npm test\nnpm test\n'), ['npm test'], 'a commented-out command is not a command');
});

test('an exec-prefixed step command reaches the guard like its bare form (voka exec-drift-blindspot)', () => {
  // The `exec` builtin replaces the shell with the command it prefixes, so
  // `exec npm run x` runs the same check as `npm run x` and must be covered;
  // only the jscpd array expansion drops out (the normalized cmd=(...) line
  // already covers it).
  assert.deepEqual(significantCommands('exec npm run new-gate\n'), ['npm run new-gate']);
  assert.deepEqual(significantCommands('exec node tools/ci/check-required-checks.mjs\n'), ['node tools/ci/check-required-checks.mjs']);
  assert.deepEqual(significantCommands('exec npx --yes jscpd@5.1.2 --config "$CONFIG" --no-tips\n'), ['npx --yes jscpd@5.1.2 --config "$CONFIG" --no-tips']);
  assert.deepEqual(significantCommands('exec "${cmd[@]}"\n'), [], 'the array expansion is covered by the cmd=(...) line, not twice');
  assert.deepEqual(significantCommands('exec chmod +x bin/kudy\n'), [], 'exec of a non-npm/npx/node command is not a significant command');
});

test('revert: an exec-prefixed workflow command parses through the production path and fails coverage when uncovered (voka exec-drift-blindspot)', () => {
  const source = [
    'jobs:',
    '  guard:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - run: |',
    '          set -euo pipefail',
    '          exec npm run new-gate',
  ].join('\n');
  const jobs = parseWorkflowJobs(source);
  assert.deepEqual(jobs[0].commands, ['npm run new-gate'], 'exec npm must parse as the npm command it runs');
  const failures = coverageFailures([['guard-required-checks.yml', jobs]], buildSteps());
  assert.ok(
    failures.some((failure) => failure.includes('guard-required-checks.yml/guard') && failure.includes('npm run new-gate')),
    failures.join('\n'),
  );
});

test('significantCommands sees compound and env-prefixed commands, not only npm-prefixed lines (voka drift-guard-compound-blind-spot)', () => {
  assert.deepEqual(significantCommands('cd web && npm test\n'), ['cd web && npm test']);
  assert.deepEqual(significantCommands('ENV=val npm ci\n'), ['ENV=val npm ci']);
  assert.deepEqual(significantCommands('sudo npm ci\n'), ['npm ci'], 'sudo runs the command it prefixes, like exec');
  assert.deepEqual(significantCommands('sudo apt-get install libnss3\n'), [], 'sudo of a non-npm command is not a significant command');
  assert.deepEqual(significantCommands('export KUDY_CHROMIUM="$(node -e x)"\n'), [], 'plumbing stays plumbing: an export assignment never runs a check');
});

test('revert: a compound workflow command parses through the production path and fails coverage when uncovered (voka drift-guard-compound-blind-spot)', () => {
  const source = [
    'jobs:',
    '  tests:',
    '    runs-on: ubuntu-latest',
    '    steps:',
    '      - run: |',
    '          set -euo pipefail',
    '          cd web && npm test',
  ].join('\n');
  const jobs = parseWorkflowJobs(source);
  assert.deepEqual(jobs[0].commands, ['cd web && npm test'], 'a compound line is significant whole; its npm tail must not drop out');
  const failures = coverageFailures([['required-checks.yml', jobs]], buildSteps());
  assert.ok(
    failures.some((failure) => failure.includes('required-checks.yml/tests') && failure.includes('cd web && npm test')),
    failures.join('\n'),
  );
});

test('the local jscpd command uses the version pinned in jscpd.yml, not its own pin', () => {
  const version = jscpdVersion();
  const entry = buildSteps().find((step) => step.id === 'jscpd');
  assert.equal(entry.cmd, `npx --yes jscpd@${version} --config .jscpd.json --no-tips .`);
  assert.deepEqual(entry.ci, [`npx --yes jscpd@${version} --config "$CONFIG" --no-tips`]);
});

test('revert: a dedupe entry before its install must fail loudly, never pass silently (voka missing-dedupe-revert-guard)', () => {
  const installed = new Set();
  assert.deepEqual(dedupeStepResult(installed, 'root').code, 1, 'reached before its install — the order is broken');
  assert.match(dedupeStepResult(installed, 'root').message, /order is broken/);
  installed.add('root');
  assert.deepEqual(dedupeStepResult(installed, 'root').code, 0, 'after its install the dedupe is a printed note');
  // Reverting the caller to a silent `return 0` (or dropping the guard test)
  // turns this assertion red: the broken order must not read as a pass.
  assert.notDeepEqual(dedupeStepResult(new Set(), 'root'), { code: 0 });
  // The pin goes through the production runStep, not only the pure helper:
  // reverting runStep's dedupe branch to a silent `return 0` turns this red.
  const outOfOrder = runStep({ id: 'lint/install (root, deduped)', deduped: 'root' }, { installed: new Set(), chromiumProbe: () => ({}) });
  assert.equal(outOfOrder, 1, 'the production runStep must fail an out-of-order dedupe entry');
});

test('chromium resolution: managed download wins, the documented system fallback applies (voka system-chromium-doc-claim)', () => {
  const noAccess = () => {};
  const managed = chromiumEnv({ probe: () => '/ms-playwright/chrome', fileExists: (p) => p === '/ms-playwright/chrome', access: noAccess });
  assert.equal(managed.KUDY_CHROMIUM, '/ms-playwright/chrome');
  const system = chromiumEnv({ probe: () => null, fileExists: (p) => p === '/usr/bin/chromium', access: noAccess });
  assert.equal(system.KUDY_CHROMIUM, '/usr/bin/chromium', 'the documented system-Chromium alternative must work');
  assert.throws(() => chromiumEnv({ probe: () => null, fileExists: () => false, access: noAccess }), /no chromium for the web journeys/,
    'neither source — a named failure, never a silent pass');
});

test('the npm scripts point at the runners (runner wiring is guarded)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['ci:local'], 'node tools/ci/ci-local.mjs');
  // The shared entry routes by platform: #124's Windows path in-place, the
  // #132 Linux runner by delegation (judge finding #156).
  assert.equal(pkg.scripts['e2e:android:local'], 'node tools/ci/android-e2e-local.mjs');
});

// #635 — the CI tests job reads issues only, so its citation ceiling is the
// newest issue's number; a local run that sees a higher ceiling passes a pull
// request citation that CI then rejects. The mirror below closes that gap.

test('newestIssueNumber is the first listing item that is not a pull request (#635)', () => {
  const pull = { number: 641, pull_request: { html_url: 'https://example.test/pull/641' } };
  assert.equal(newestIssueNumber([pull, { number: 640 }]), '640', 'a developer token lists pull requests; the CI tests job never sees them');
  assert.equal(newestIssueNumber([{ number: 640 }]), '640');
  assert.throws(() => newestIssueNumber([pull]), /no issue/, 'a listing of pull requests only is not a ceiling');
  assert.throws(() => newestIssueNumber([]), /no issue/);
  assert.throws(() => newestIssueNumber([{ number: '640' }]), /no issue/, 'a number that is not an integer is not a ceiling');
});

test('liveIssueCeiling asks the origin repository for the listing, past pull requests (#635)', () => {
  const listing = [{ number: 641, pull_request: {} }, { number: 640 }, { number: 639 }];
  const calls = [];
  // The listing honours per_page like the API does.
  const run = (command, args) => {
    calls.push([command, ...args]);
    if (command === 'git') return 'git@github.com:kudy-vk/KUDY.git\n';
    return JSON.stringify(listing.slice(0, Number(args[1].match(/per_page=(\d+)/)[1])));
  };
  assert.equal(liveIssueCeiling({ run }), '640');
  assert.deepEqual(calls, [
    ['git', 'remote', 'get-url', 'origin'],
    ['gh', 'api', 'repos/kudy-vk/KUDY/issues?state=all&sort=created&direction=desc&per_page=100'],
  ]);
  assert.throws(() => liveIssueCeiling({ run: (command) => (command === 'git' ? '/home/me/KUDYapp\n' : '[]') }), /origin is not a GitHub remote/);
});

test('issueCeiling follows the newest issue unless the caller sets the variable (#635)', () => {
  // The runner's own environment is pinned: with the variable set by the
  // host, the nothing-set branch must still be the one under test.
  const previous = process.env.KUDY_MAX_ISSUE_NUMBER;
  delete process.env.KUDY_MAX_ISSUE_NUMBER;
  try {
    const live = () => '640';
    const down = Object.assign(new Error('Command failed: gh api'), { stderr: Buffer.from('\nHTTP 401: Bad credentials (example.test)\n') });
    assert.deepEqual(issueCeiling({ resolveLive: live }), {
      value: '640',
      notes: ['KUDY_MAX_ISSUE_NUMBER=640 — the newest issue, the ceiling the CI tests job sees (it reads issues only, so pull requests are filtered out)'],
    });
    assert.deepEqual(issueCeiling({ resolveLive: live, given: '640' }), {
      value: '640',
      notes: ['KUDY_MAX_ISSUE_NUMBER=640 is set by the caller and matches the newest issue'],
    });
    const drifted = issueCeiling({ resolveLive: live, given: '641' });
    assert.equal(drifted.value, '641', 'the caller value is kept — the citation guard itself fails closed on it');
    assert.match(drifted.notes[0], /^WARNING: KUDY_MAX_ISSUE_NUMBER=641 is set by the caller, but the CI tests job sees 640 \(the newest issue\)/);
    assert.match(drifted.notes[0], /unset the variable to follow CI$/);
    const offline = issueCeiling({ resolveLive: () => { throw down; } });
    assert.equal(offline.value, undefined, 'nothing resolved — npm test keeps the offline baseline snapshot');
    assert.match(offline.notes[0], /^the newest issue was not resolved \(HTTP 401: Bad credentials \(example\.test\)\) — npm test falls back to the offline baseline snapshot; sign in to gh or set KUDY_MAX_ISSUE_NUMBER to the newest issue number$/);
    const callerOffline = issueCeiling({ resolveLive: () => { throw new Error('gh: command not found\nsecond line'); }, given: '640' });
    assert.equal(callerOffline.value, '640');
    assert.deepEqual(callerOffline.notes, ['KUDY_MAX_ISSUE_NUMBER=640 is set by the caller; the newest issue was not resolved (gh: command not found), so it is not compared with the CI tests job ceiling']);
    // The variable the runner itself got is the caller value.
    process.env.KUDY_MAX_ISSUE_NUMBER = '641';
    assert.equal(issueCeiling({ resolveLive: live }).value, '641');
  } finally {
    if (previous === undefined) delete process.env.KUDY_MAX_ISSUE_NUMBER;
    else process.env.KUDY_MAX_ISSUE_NUMBER = previous;
  }
});

test('the tests step runs under the ceiling the CI tests job sees, right after the mirror step (#635)', () => {
  const steps = buildSteps();
  const mirror = steps.findIndex((step) => step.id === 'tests/resolve current issue reference ceiling');
  assert.ok(mirror > steps.findIndex((step) => step.id === 'tests/install lockfile-pinned Chromium'), 'the mirror comes after the installs, like the workflow step');
  assert.equal(steps[mirror].ceiling, true);
  assert.equal(steps[mirror].job, 'tests');
  assert.equal(steps[mirror + 1].id, 'tests', 'the mirror feeds npm test directly');
  assert.equal(steps[mirror + 1].needsCeiling, true);
});

test('revert: runStep prints the ceiling notes and passes the value to npm test as KUDY_MAX_ISSUE_NUMBER (#635)', () => {
  const printed = [];
  const log = console.log;
  console.log = (line) => printed.push(line);
  const spawned = [];
  const spawn = (command, options) => { spawned.push({ command, options }); return { status: 0 }; };
  const installed = new Set();
  const chromiumProbe = () => ({});
  try {
    const ceilingProbe = () => ({ value: '987654', notes: ['KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue'] });
    const steps = buildSteps();
    const mirror = steps.find((step) => step.ceiling === true);
    assert.equal(runStep(mirror, { installed, chromiumProbe, ceilingProbe, spawn }), 0);
    assert.deepEqual(spawned, [], 'the mirror resolves in-process, not as a shell command');
    assert.deepEqual(printed, ['NOTE [tests/resolve current issue reference ceiling] KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue']);
    const tests = steps.find((step) => step.id === 'tests');
    assert.equal(runStep(tests, { installed, chromiumProbe, ceilingProbe, spawn }), 0);
    assert.equal(spawned[0].command, 'npm test');
    assert.equal(spawned[0].options.env.KUDY_MAX_ISSUE_NUMBER, '987654');
    assert.equal(spawned[0].options.env.PATH, process.env.PATH, 'the rest of the environment is kept');
    // Nothing resolved and nothing set by the caller: npm test gets the environment it always had.
    assert.equal(runStep(tests, { installed, chromiumProbe, ceilingProbe: () => ({ value: undefined, notes: [] }), spawn }), 0);
    assert.equal(spawned[1].options.env.KUDY_MAX_ISSUE_NUMBER, process.env.KUDY_MAX_ISSUE_NUMBER);
  } finally {
    console.log = log;
  }
});

test('the mirror follows the workflow: the tests job still reads issues only and still asks the same listing (#635)', () => {
  const job = YAML.parse(readWorkflow('required-checks.yml')).jobs.tests;
  assert.equal(job.permissions?.issues, 'read', 'the tests job resolves the ceiling from the issues API');
  assert.equal(job.permissions?.['pull-requests'], undefined, 'the tests job cannot read pull requests — the reason defaultLiveCeiling filters them out; a gained permission makes the filter wrong');
  const [ciCommand] = buildSteps().find((step) => step.ceiling === true).ci;
  const ceilingStep = job.steps.find((step) => step.name === 'resolve current issue reference ceiling');
  assert.ok(ceilingStep?.run.includes(ciCommand), `the workflow's ceiling step no longer runs the command the mirror stands in for: ${ciCommand}`);
  // The same listing request — all parameters but per_page, which is wider
  // only because the developer's token sees pull requests.
  let asked;
  const record = (command, args) => {
    if (command === 'git') return 'git@github.com:kudy-vk/KUDY.git';
    asked = args[1];
    return '[{"number":640}]';
  };
  liveIssueCeiling({ run: record });
  const listing = (url) => url.slice(url.indexOf('issues?')).split('"')[0].replace(/per_page=\d+/, '');
  assert.equal(listing(asked), listing(ciCommand));
});
