// #132 — the one command behind `npm run ci:local`: the fast CI checks, on
// the Linux dev host, in the same order as `.github/workflows/`. Since the
// hosted Android E2E job stopped running on pull requests (PR #125), this is
// the pre-push fast check. See docs/agent-rules/android-e2e-local.md for
// risk-based Android PR verification.
//
//   npm run ci:local            # full list, stops at the first failure
//
// Order parity with CI is not restated here and then hoped for: the drift
// guard (tools/ci/ci-local.test.mjs) parses the four fast workflow files and
// fails when a workflow step's command is missing from buildSteps() below or
// when the job order drifts. Install steps (`npm ci`) run once per area —
// root and web — like the first CI job that uses them; the later jobs' `npm ci`
// entries stay in the list (the guard counts them) but execute as a printed
// dedupe note, because npm ci is idempotent and CI runners start empty while
// a dev host keeps its node_modules.
//
// The windows-portable job is listed as skipped on Linux: it is the
// Windows-only portable subset (runs-on: windows-latest) pinned by
// tools/ci/check-required-checks.mjs (G20.17, G21.36, G20.37).
//
// Before `npm test` the runner mirrors the CI tests job's issue reference
// ceiling (its step "resolve current issue reference ceiling", issue #635).
// That job's token reads issues and pull requests, so its ceiling is the
// repository's newest number — of either kind — and the mirror asks the same
// listing. The resolved value reaches npm test as KUDY_MAX_ISSUE_NUMBER. A
// caller-set value is kept and a mismatch with the newest number is printed
// as a warning, never a stop; without gh or network npm test runs as before,
// on the offline baseline snapshot, and the log says so.
//
// Exit codes: 0 every step green; the first failing step's own exit status
// otherwise. On Windows this runner refuses with exit 3 — the Windows host
// setup is issue #124, and a half-running list would be a false pass.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// The fast workflows in execution order (issue #132, criterion 1).
export const FAST_WORKFLOWS = ['required-checks.yml', 'web-e2e.yml', 'jscpd.yml', 'guard-required-checks.yml'];

export const WINDOWS_ONLY_SKIP = 'Windows-only job (runs-on: windows-latest) — skipped on the Linux host';

// A dedupe entry reached before its install step means the step list order
// broke — silently treating it as a pass would skip an npm ci (voka finding
// deduped-silent-skip). Pure so the revert guard can pin it: reverting the
// caller to a silent `return 0` must turn the guard test red
// (implementation-rules 1).
export function dedupeStepResult(installed, area) {
  if (installed.has(area)) return { code: 0 };
  return { code: 1, message: 'dedupe entry reached before its install step — the step list order is broken' };
}

// Read the pinned jscpd version from the CI workflow itself, so the local
// gate cannot drift from the CI gate (tools/ci/check-required-checks.mjs
// already forces the same version onto AGENTS.md).
export function jscpdVersion(workflowFile = path.join(REPO_ROOT, '.github', 'workflows', 'jscpd.yml')) {
  const version = fs.readFileSync(workflowFile, 'utf8').match(/jscpd@(\d+\.\d+\.\d+)/);
  if (!version) throw new Error(`jscpd.yml has no pinned jscpd@<version> — cannot derive the local command`);
  return version[1];
}

// The ordered local step list. `ci` carries the exact workflow command(s) an
// entry stands in for when the local command differs from the CI text (the
// skipped Windows job, the jscpd script construction); `install`/`deduped`
// carry the npm-ci area ('root' | 'web') that executes once / is deduped.
export function buildSteps({ jscpd: version = jscpdVersion() } = {}) {
  return [
    // --- required-checks.yml: scope (the docs-only marker CI jobs read) ---
    {
      id: 'scope/docs-only', job: 'scope', workflow: 'required-checks.yml', cwd: '.',
      cmd: 'node tools/ci/docs-only-scope.mjs "$(git merge-base origin/main HEAD)" "$(git rev-parse HEAD)"',
      // The CI command's tail is GitHub-context expressions; the script path
      // prefix is the drift-sensitive part, so coverage matches the prefix.
      ci: ['node tools/ci/docs-only-scope.mjs'],
    },
    // --- required-checks.yml: tests ---
    { id: 'tests/install (root)', job: 'tests', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: '.', install: 'root' },
    { id: 'tests/install (web)', job: 'tests', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: 'web', install: 'web' },
    // #248: the browser tests in npm test (test/about-map-browser.test.mjs) need Chromium.
    {
      id: 'tests/install lockfile-pinned Chromium', job: 'tests', workflow: 'required-checks.yml',
      cmd: 'npx playwright install --with-deps chromium', cwd: '.', distroDeps: true,
    },
    // #635: the ceiling the CI tests job resolves before its own `npm test`.
    // Resolved in-process (issueCeiling below) — `ci` is the workflow command
    // it stands in for, and the guard test pins that command to the workflow.
    {
      id: 'tests/resolve current issue reference ceiling', job: 'tests', workflow: 'required-checks.yml',
      ci: ['gh api "repos/$GITHUB_REPOSITORY/issues?state=all&sort=created&direction=desc&per_page=1" --jq \'.[0].number\''],
      ceiling: true,
    },
    { id: 'tests', job: 'tests', workflow: 'required-checks.yml', cmd: 'npm test', cwd: '.', needsCeiling: true },
    // --- required-checks.yml: windows-portable (skipped on Linux) ---
    {
      id: 'windows-portable', job: 'windows-portable', workflow: 'required-checks.yml', skip: WINDOWS_ONLY_SKIP,
      ci: [
        'node --test --experimental-strip-types test/design-tokens.test.mjs supabase/functions/_shared/fixtures-hygiene.test.ts',
        'node --test "tools/android-build/*.test.mjs"',
        'npm ci',
        'npm ci',
        'node --test --experimental-strip-types --experimental-test-module-mocks tools/ci/adapter-revert-guard.test.mjs tools/ci/windows-android-build-guard.test.mjs tools/i18n/check-messages.test.mjs tools/i18n/generate-messages.test.mjs web/lib/content/attribution-guard.test.ts web/lib/content/exported-language.test.ts',
      ],
    },
    // --- required-checks.yml: lint ---
    { id: 'lint/install (root, deduped)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: '.', deduped: 'root' },
    { id: 'lint/install (web, deduped)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: 'web', deduped: 'web' },
    { id: 'lint/typecheck (root + services)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npm run typecheck', cwd: '.' },
    { id: 'lint/typecheck (web)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npx tsc --noEmit -p web', cwd: '.' },
    { id: 'lint/arch:check (real repository graph)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npm run arch:check', cwd: '.' },
    { id: 'lint/eslint (typed, product zones, against the baseline)', job: 'lint', workflow: 'required-checks.yml', cmd: 'npm run lint', cwd: '.' },
    // --- required-checks.yml: server-typecheck ---
    { id: 'server-typecheck', job: 'server-typecheck', workflow: 'required-checks.yml', cmd: 'npm run server:typecheck', cwd: '.' },
    // --- required-checks.yml: engine-regressions ---
    { id: 'engine-regressions/install (root, deduped)', job: 'engine-regressions', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: '.', deduped: 'root' },
    { id: 'engine-regressions', job: 'engine-regressions', workflow: 'required-checks.yml', cmd: 'npm run engine:regressions', cwd: '.' },
    // --- required-checks.yml: web-build ---
    { id: 'web-build/install (web, deduped)', job: 'web-build', workflow: 'required-checks.yml', cmd: 'npm ci', cwd: 'web', deduped: 'web' },
    { id: 'web-build', job: 'web-build', workflow: 'required-checks.yml', cmd: 'npm run build', cwd: 'web' },
    // --- required-checks.yml: gitleaks ---
    { id: 'gitleaks', job: 'gitleaks', workflow: 'required-checks.yml', cmd: 'node tools/ci/fetch-gitleaks.mjs', cwd: '.' },
    // --- web-e2e.yml: journeys ---
    {
      id: 'journeys/scope (docs-only)', job: 'scope', workflow: 'web-e2e.yml', cwd: '.',
      cmd: 'node tools/ci/docs-only-scope.mjs "$(git merge-base origin/main HEAD)" "$(git rev-parse HEAD)"',
      ci: ['node tools/ci/docs-only-scope.mjs'],
    },
    { id: 'journeys/install (root, deduped)', job: 'journeys', workflow: 'web-e2e.yml', cmd: 'npm ci', cwd: '.', deduped: 'root' },
    { id: 'journeys/install (web, deduped)', job: 'journeys', workflow: 'web-e2e.yml', cmd: 'npm ci', cwd: 'web', deduped: 'web' },
    {
      id: 'journeys/install lockfile-pinned Chromium', job: 'journeys', workflow: 'web-e2e.yml',
      cmd: 'npx playwright install --with-deps chromium', cwd: '.',
      // On a Debian-family host this runs exactly like CI. Playwright's
      // --with-deps only knows Debian-family package managers, so on other
      // distros (Arch/CachyOS) it installs the browser without the distro
      // packages and says so — the deviation is printed, never silent.
      distroDeps: true,
    },
    { id: 'journeys/web journeys (build and test)', job: 'journeys', workflow: 'web-e2e.yml', cmd: 'npm run e2e:web', cwd: '.', needsChromium: true },
    // --- jscpd.yml: jscpd ---
    {
      id: 'jscpd/scope (docs-only)', job: 'scope', workflow: 'jscpd.yml', cwd: '.',
      cmd: 'node tools/ci/docs-only-scope.mjs "$(git merge-base origin/main HEAD)" "$(git rev-parse HEAD)"',
      ci: ['node tools/ci/docs-only-scope.mjs'],
    },
    {
      id: 'jscpd', job: 'jscpd', workflow: 'jscpd.yml', cwd: '.',
      cmd: `npx --yes jscpd@${version} --config .jscpd.json --no-tips .`,
      ci: [`npx --yes jscpd@${version} --config "$CONFIG" --no-tips`],
    },
    // --- guard-required-checks.yml: guard ---
    { id: 'guard', job: 'guard', workflow: 'guard-required-checks.yml', cmd: 'node tools/ci/check-required-checks.mjs', cwd: '.' },
    { id: 'guard/pr-body fixtures', job: 'guard', workflow: 'guard-required-checks.yml', cmd: 'node --test tools/ci/pr-body-check.test.mjs', ci: ['node tools/ci/pr-body-check.mjs'], cwd: '.' },
  ];
}

// Significant commands of one workflow `run:` script: the npm/npx/node
// invocations, with the jscpd workflow's `cmd=(npx …)` array construction
// normalized to the npx line it executes. A leading `exec ` or `sudo ` —
// both run the command they prefix — is stripped, so `exec npm run x` and
// `sudo npm ci` reach the coverage check like their bare forms (voka
// findings exec-drift-blindspot, drift-guard-compound-blind-spot); the array
// expansion `exec "${cmd[@]}"` then no longer names npm/npx/node and drops
// out on its own — the array is already covered by the normalized cmd=(…)
// line. The npm/npx/node match sits anywhere in the line, not only at its
// start, so a compound (`cd web && npm test`) or env-prefixed (`ENV=val npm
// ci`) step becomes significant whole and must be covered verbatim by a
// ci:local entry (voka finding drift-guard-compound-blind-spot). Plumbing —
// set/export/test/echo/printf/mkdir/grep/read and pure shell assignments —
// never runs a check and is ignored.
const PLUMBING_PREFIXES = ['set ', 'export ', 'test ', 'echo ', 'printf ', 'mkdir ', 'grep ', 'read ', '[ '];

export function significantCommands(runScript) {
  return runScript
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .filter((line) => !PLUMBING_PREFIXES.some((prefix) => line.startsWith(prefix)))
    .map((line) => line.replace(/^(?:exec|sudo)\s+/, ''))
    .filter((line) => /\b(?:npm|npx|node)\b/.test(line))
    .map((line) => (line.startsWith('cmd=(') ? line.replace(/^cmd=\(/, '').replace(/\)$/, '') : line));
}

// { job, runsOn, commands[] } per job, in file order — the shape the drift
// guard consumes.
export function parseWorkflowJobs(source) {
  const workflow = YAML.parse(source);
  return Object.entries(workflow.jobs).map(([job, def]) => ({
    job,
    runsOn: def['runs-on'] ?? null,
    commands: (def.steps ?? []).flatMap((step) => (typeof step.run === 'string' ? significantCommands(step.run) : [])),
  }));
}

// Drift check: every significant command of every fast workflow job must be
// covered by exactly one entry of the same job, and the entry job order must
// match the workflow file order. Returns failure messages; an empty list
// means ci:local cannot drift from CI.
export function coverageFailures(workflows, steps) {
  const failures = [];
  const byWorkflow = new Map();
  for (const step of steps) {
    if (!byWorkflow.has(step.workflow)) byWorkflow.set(step.workflow, []);
    byWorkflow.get(step.workflow).push(step);
  }
  for (const [name, jobs] of workflows) {
    const entries = byWorkflow.get(name);
    if (!entries) {
      failures.push(`${name}: ci:local has no steps for this workflow`);
      continue;
    }
    const entryJobs = [...new Set(entries.map((entry) => entry.job))];
    const jobOrder = jobs.map(({ job }) => job).join(' → ');
    if (entryJobs.join(' → ') !== jobOrder) {
      failures.push(`${name}: ci:local job order ${entryJobs.join(' → ') || '(none)'} does not match the workflow order ${jobOrder}`);
    }
    for (const { job, commands } of jobs) {
      const jobEntries = entries.filter((entry) => entry.job === job);
      for (const command of commands) {
        // One entry can stand in for several workflow commands (the skipped
        // Windows job, the deduped npm ci), so entries are not consumed. An
        // entry's `ci` string matches as a prefix when the workflow command's
        // tail is CI-context plumbing (the docs-only scope job's GitHub
        // expressions) — the script path stays drift-sensitive.
        const covered = jobEntries.some((entry) => (entry.ci ?? [entry.cmd]).some(
          (x) => x === command || (entry.ci !== undefined && command.startsWith(x)),
        ));
        if (!covered) {
          failures.push(`${name}/${job}: workflow command missing from ci:local: ${command}`);
        }
      }
    }
  }
  for (const step of steps) {
    if (!FAST_WORKFLOWS.includes(step.workflow)) failures.push(`ci:local step ${step.id} names an unknown workflow ${step.workflow}`);
    if (step.skip && step.job !== 'windows-portable') failures.push(`ci:local step ${step.id} skips but is not the Windows-only job`);
    if (!step.skip && step.job === 'windows-portable') failures.push(`ci:local step ${step.id} must list the Windows-only job as skipped`);
  }
  return failures;
}

// Resolve the playwright chromium path the CI journey step exports as
// KUDY_CHROMIUM. Runs inside the journeys step: on a fresh host the
// Chromium install step has already run, and a missing binary fails that
// step with a named reason instead of crashing before the first step.
// The playwright-managed chromium path, with the harness's own system
// fallback (the same candidate list web/test-browser/cdp-browser.mjs
// findChromiumBinary() uses) when the managed download is missing — the
// setup doc offers a system Chromium as the alternative, so the journeys
// step must accept it too (voka finding system-chromium-doc-claim).
const SYSTEM_CHROMIUM_CANDIDATES = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/sbin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
];

export function chromiumEnv({ probe = defaultChromiumProbe, fileExists = (p) => fs.existsSync(p), access = (p) => fs.accessSync(p, fs.constants.X_OK) } = {}) {
  const executable = probe();
  if (executable && fileExists(executable)) {
    access(executable);
    return { KUDY_CHROMIUM: executable };
  }
  const system = SYSTEM_CHROMIUM_CANDIDATES.find((candidate) => fileExists(candidate));
  if (system) {
    access(system);
    return { KUDY_CHROMIUM: system };
  }
  throw new Error('no chromium for the web journeys — neither the playwright-managed download nor a system chromium; run the Chromium install step');
}

function defaultChromiumProbe() {
  const probe = spawnSync(process.execPath, ['-e', `process.stdout.write(require('playwright').chromium.executablePath())`], {
    cwd: REPO_ROOT, encoding: 'utf8',
  });
  const executable = probe.status === 0 ? probe.stdout.trim() : '';
  if (!executable || !fs.existsSync(executable)) {
    return null;
  }
  return executable;
}

// The CI tests job resolves its issue reference ceiling from the issues API:
// the first item of the listing — an issue or a pull request, the job's token
// reads both — is the ceiling. Fail-closed on a listing without a number.
export function newestReferenceNumber(items) {
  const newest = items[0];
  if (!Number.isSafeInteger(newest?.number) || newest.number <= 0) throw new Error('the issue listing carries no issue or pull request');
  return String(newest.number);
}

// { value, notes } for the tests step. `value` is the KUDY_MAX_ISSUE_NUMBER
// npm test runs with — undefined leaves the decision to the offline baseline
// snapshot, as before this mirror — and `notes` are the lines the ceiling
// step prints. A caller-set value always wins: the citation guard itself
// fails closed on a stale one, so a mismatch with the newest number is a
// printed warning, not a stop. `resolveLive` and `given` are injectable so
// the guard tests pin every branch without gh or network.
export function issueCeiling({ resolveLive = liveIssueCeiling, given = process.env.KUDY_MAX_ISSUE_NUMBER, consumer = 'npm test' } = {}) {
  let live;
  let failure;
  try {
    live = resolveLive();
  } catch (error) {
    failure = (error.stderr?.toString().trim() || error.message).split('\n')[0];
  }
  if (failure !== undefined) {
    return {
      value: given,
      notes: [given === undefined
        ? `the newest issue or pull request was not resolved (${failure}) — ${consumer} falls back to the offline baseline snapshot; sign in to gh or set KUDY_MAX_ISSUE_NUMBER to the newest issue or pull request number`
        : `KUDY_MAX_ISSUE_NUMBER=${given} is set by the caller; the newest issue or pull request was not resolved (${failure}), so it is not compared with the CI tests job ceiling`],
    };
  }
  if (given === undefined) {
    return { value: live, notes: [`KUDY_MAX_ISSUE_NUMBER=${live} — the newest issue or pull request, the ceiling the CI tests job sees (its token reads both)`] };
  }
  return {
    value: given,
    notes: [given === live
      ? `KUDY_MAX_ISSUE_NUMBER=${given} is set by the caller and matches the newest number`
      : `WARNING: KUDY_MAX_ISSUE_NUMBER=${given} is set by the caller, but the CI tests job sees ${live} (the newest issue or pull request) — the two sides judge a citation between them differently; unset the variable to follow CI`],
  };
}

// The listing arrives as the workflow's own request returns it. Anything but
// a JSON list is named, so the offline note says what was wrong with the
// answer instead of a parser's message (#643).
function parseListing(page) {
  let items;
  try {
    items = JSON.parse(page);
  } catch {
    throw new Error('the issue listing is not JSON');
  }
  if (!Array.isArray(items)) throw new Error('the issue listing is not a list');
  return items;
}

const GH_REQUEST_TIMEOUT_MS = 15000;

// The same listing request as the workflow's own step: the tests job's token
// reads issues and pull requests (issue #635), so the newest item of either
// kind is the ceiling. The guard test pins this very call to the workflow's
// request; `run` is the process spawn, injectable for that test. The request
// is bounded in time: a hung gh must not hang the run.
export function liveIssueCeiling({ run = execFileSync } = {}) {
  const origin = run('git', ['remote', 'get-url', 'origin'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
  const slug = origin.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?\/?$/);
  if (!slug) throw new Error(`origin is not a GitHub remote: ${origin}`);
  const page = run('gh', ['api', `repos/${slug[1]}/issues?state=all&sort=created&direction=desc&per_page=1`], {
    cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: GH_REQUEST_TIMEOUT_MS,
  });
  return newestReferenceNumber(parseListing(page));
}

// One resolution per run: the first caller pays, the rest reuse the value —
// the note the ceiling step prints is the value the tests step runs with.
function memoized(resolve) {
  let resolved;
  return () => (resolved ??= resolve());
}

// One step of the local run: prints its outcome and returns the exit code
// the runner should propagate (0 = green/deduped/skipped). Exported for the
// revert guard: the dedupe-before-install branch must fail through THIS
// production path, not only through the pure helper (voka finding
// dedupe-guard-not-wired), and so must the ceiling notes and the
// KUDY_MAX_ISSUE_NUMBER the tests step passes.
export function runStep(step, { installed, chromiumProbe, ceilingProbe, spawn = spawnSync }) {
  if (step.skip) {
    console.log(`SKIP [${step.workflow}/${step.job}] ${step.skip}`);
    return 0;
  }
  if (step.deduped !== undefined) {
    const dedupe = dedupeStepResult(installed, step.deduped);
    if (dedupe.code === 0) {
      console.log(`DEDUPED [${step.id}] npm ci for ${step.deduped} already ran above`);
      return 0;
    }
    console.error(`FAIL [${step.id}] ${dedupe.message}`);
    return 1;
  }
  if (step.install !== undefined) {
    installed.add(step.install);
  }
  let env = process.env;
  if (step.needsChromium === true) {
    try {
      env = { ...process.env, ...chromiumProbe() };
    } catch (error) {
      console.error(`FAIL [${step.id}] ${error.message}`);
      return 1;
    }
  }
  if (step.ceiling === true) {
    for (const note of ceilingProbe().notes) console.log(`NOTE [${step.id}] ${note}`);
    return 0;
  }
  if (step.needsCeiling === true) {
    const { value } = ceilingProbe();
    if (value !== undefined) env = { ...env, KUDY_MAX_ISSUE_NUMBER: value };
  }
  let command = step.cmd;
  if (step.distroDeps === true && !fs.existsSync('/etc/debian_version')) {
    command = step.cmd.replace(' --with-deps', '');
    console.log(`NOTE [${step.id}] not a Debian-family host — playwright --with-deps only knows Debian package managers; installing the browser without distro packages`);
  }
  console.log(`RUN [${step.id}] $ ${command}${step.cwd !== '.' ? ` (cwd: ${step.cwd})` : ''}`);
  const result = spawn(command, {
    shell: true,
    cwd: path.join(REPO_ROOT, step.cwd ?? '.'),
    stdio: 'inherit',
    env,
  });
  if (result.status !== 0) {
    console.error(`FAIL [${step.id}] exit ${result.status ?? `signal ${result.signal}`}`);
    return result.status ?? 1;
  }
  return 0;
}

async function main() {
  if (process.platform === 'win32') {
    console.error('ci:local: NOT-VERIFIED (win32) — the Windows host path is issue #124; refusing to run a half-list that would read as a pass');
    return 3;
  }
  const chromiumProbe = memoized(() => chromiumEnv());
  const ceilingProbe = memoized(issueCeiling);
  const steps = buildSteps();
  const installed = new Set();
  for (const step of steps) {
    const status = runStep(step, { installed, chromiumProbe, ceilingProbe });
    if (status !== 0) return status;
  }
  const skipped = steps.filter((step) => step.skip).map((step) => step.id);
  console.log(`ci:local: OK — ${steps.length - skipped.length} step(s) green, skipped on Linux: ${skipped.join(', ') || 'none'}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  process.exitCode = await main();
}
