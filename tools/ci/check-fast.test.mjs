// Guards for `npm run check:fast` (tools/ci/check-fast.mjs): how the change
// set is read, which suites a change selects, the orchestration, and the
// wiring the loop relies on — the script entry, incremental tsc and the jest
// worker limits. Reverting any of them turns this suite red
// (implementation-rules 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { BASELINE_FILE, CITATION_GUARD, WAVES, buildImportGraph, buildSteps, changedFiles, chunkByBudget, main, npmRun, parseArchScript, parseBaseline, partitionBaseline, planChecks, runCommand, selectJestTests, selectNodeTests } from './check-fast.mjs';
import { issueCeiling } from './ci-local.mjs';
import { nodeTestFlags } from './test-discovery.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// An in-memory tree with every specifier shape the selection resolves.
const tree = {
  'core/index.ts': 'export const x = 1;',
  'core/model.ts': 'export const m = 1;',
  'services/api.ts': 'export const api = 1;',
  'components/card.tsx': 'import { m } from "../core/model";\nimport { api } from "../services/api.js";\nexport const Card = 1;',
  'app/screens/profile.tsx': 'import { Card } from "../../components/card";\nexport default Card;',
  'tools/x/reader.mjs': 'import { api } from "../../services/api.ts";\nexport const read = api;',
  // jest owns the .tsx suite; node --test owns the rest
  'test/render.test.tsx': 'import Profile from "../app/screens/profile";\nimport { Card } from "../components/card";\nexport default Profile(Card);',
  'test/model.test.ts': 'import { m } from "../core/model";\nexport default m;',
  'test/card.test.ts': 'import { Card } from "../components/card.js";\nexport default Card;',
  'test/dir.test.ts': 'import { x } from "../core";\nexport default x;',
  'test/chain.test.ts': 'import { read } from "../tools/x/reader.mjs";\nexport default read;',
  'test/dyn.test.ts': 'export const load = () => import("../services/api.ts");',
  'test/req.test.mjs': 'export const api = require("../services/api.ts");',
  'test/mock.test.ts': 'jest.mock("../services/api", () => ({}));',
  'tools/x/guard.test.mjs': 'const card = readFileSync(join(root, "components/card.tsx"));\nconst config = readFileSync(join(root, "jest.config.js"));\nconst rules = readFileSync(join(root, "AGENTS.md"));',
  // a guard that names a document without reading any code
  'tools/x/rules.test.mjs': 'const rules = readFileSync("AGENTS.md", "utf8");',
  'AGENTS.md': '# Agent instructions\n',
  'tools/x/other.test.mjs': 'import fs from "node:fs";\nconst named = "city-model.ts";',
};
const files = Object.keys(tree).sort();
const graph = buildImportGraph(files, (file) => tree[file] ?? null);
const select = (changed) => selectNodeTests({ changed, files, importers: graph.importers, text: graph.text });
const arch = { zones: ['core', 'components'], inputs: ['.dependency-cruiser.cjs', 'tools/arch/baseline.json', 'package.json'] };
const plan = (paths, jestMode = 'direct') => planChecks({
  files: paths.map((entry) => (typeof entry === 'string' ? { path: entry, deleted: false } : entry)),
  arch,
  sources: files,
  importers: graph.importers,
  text: graph.text,
  jestMode,
});

test('selection: suites that import a changed file — extensionless, explicit, .js-naming-.ts and directory index', () => {
  assert.deepEqual(select(['core/model.ts']), ['test/card.test.ts', 'test/model.test.ts']);
  assert.deepEqual(select(['services/api.ts']), ['test/card.test.ts', 'test/chain.test.ts', 'test/dyn.test.ts', 'test/mock.test.ts', 'test/req.test.mjs']);
  assert.deepEqual(select(['core/index.ts']), ['test/dir.test.ts']);
});

test('selection: the changed suite itself and the guards that name a changed path', () => {
  assert.deepEqual(select(['tools/x/other.test.mjs']), ['tools/x/other.test.mjs']);
  assert.deepEqual(select(['components/card.tsx']), ['test/card.test.ts', 'tools/x/guard.test.mjs']);
  assert.deepEqual(select(['jest.config.js']), ['tools/x/guard.test.mjs']);
});

test('selection: a changed document reaches the guard suites that name it, and only them (#583)', () => {
  assert.deepEqual(select(['AGENTS.md']), ['tools/x/guard.test.mjs', 'tools/x/rules.test.mjs']);
  const planned = plan(['AGENTS.md']);
  assert.deepEqual(planned.node, { tests: ['tools/x/guard.test.mjs', 'tools/x/rules.test.mjs'] });
  assert.match(planned.tsc.skip, /no TypeScript, JavaScript or JSON file changed/, 'no code changed, the type check still skips');
});

test('selection: a longer file name does not count as a mention, and a jest .tsx suite is never node-selected', () => {
  // tools/x/other.test.mjs names `city-model.ts`; `model.ts` changed.
  assert.ok(!select(['core/model.ts']).includes('tools/x/other.test.mjs'));
  assert.deepEqual(select(['app/screens/profile.tsx']), []);
});

test('selection: jest runs the .tsx suites that import a changed file directly', () => {
  const suites = (changed) => selectJestTests({ changed, importers: graph.importers });
  assert.deepEqual(suites(['app/screens/profile.tsx']), ['test/render.test.tsx']);
  assert.deepEqual(suites(['components/card.tsx']), ['test/render.test.tsx']);
  assert.deepEqual(suites(['test/render.test.tsx']), ['test/render.test.tsx']);
  assert.deepEqual(suites(['core/model.ts']), [], 'a file no suite imports directly selects nothing');
});

test('documentation: related Jest selection cites the measured example (#591)', () => {
  const source = fs.readFileSync(path.join(root, 'tools/ci/check-fast.mjs'), 'utf8');
  const comment = source.match(/(?:^\/\/[^\n]*\n)+(?=export function selectJestTests)/m)?.[0] ?? '';
  assert.match(comment, /2026-12-05/);
  assert.match(comment, /components\/walk-progress\.tsx/);
  assert.match(comment, /31 of 58 suites/);
  assert.match(comment, /53–55 s/);
  assert.doesNotMatch(comment, /nearly every suite/);
});

const SHA = 'c'.repeat(40);
// git stub keyed by the arguments without the trailing -z; an Error answer throws.
const gitStub = (answers) => (command, args) => {
  assert.equal(command, 'git');
  const answer = answers[args.filter((arg) => arg !== '-z').join(' ')];
  if (answer === undefined) throw new Error(`unexpected git call: ${args.join(' ')}`);
  if (answer instanceof Error) throw answer;
  return answer;
};

test('change set: branch commits, uncommitted edits and untracked files, deletions kept', () => {
  const changes = changedFiles({
    exists: (full) => !full.endsWith('gone.ts'),
    git: gitStub({
      'merge-base origin/main HEAD': `${SHA}\n`,
      [`diff --name-only ${SHA} HEAD`]: 'a.ts\0b.tsx\0',
      'diff --name-only HEAD': 'b.tsx\0c.ts\0gone.ts\0',
      'ls-files --others --exclude-standard': 'new file.ts\0',
    }),
  });
  assert.deepEqual(changes, {
    base: SHA,
    files: [
      { path: 'a.ts', deleted: false },
      { path: 'b.tsx', deleted: false },
      { path: 'c.ts', deleted: false },
      { path: 'gone.ts', deleted: true },
      { path: 'new file.ts', deleted: false },
    ],
  });
});

test('change set: an unreadable base or change set is an error, never an empty run', () => {
  assert.match(changedFiles({ git: gitStub({}) }).error, /git fetch origin/);
  assert.match(changedFiles({
    git: gitStub({ 'merge-base origin/main HEAD': SHA, [`diff --name-only ${SHA} HEAD`]: new Error('fatal: bad object') }),
  }).error, /git failed while listing the change set: fatal: bad object/);
});

test('change set: CHECK_FAST_BASE moves the base for work that grows from another branch', async () => {
  const run = runner();
  const answers = {
    ...changeAnswers('docs/overview.md\0'),
    'merge-base origin/release HEAD': SHA,
    [LS_SOURCES]: 'test/model.test.ts\0',
  };
  assert.equal(await main({
    cwd: root, exists: () => true, env: { CHECK_FAST_BASE: 'origin/release' }, baseline: null, run: run.run,
    git: (command, args) => {
      const answer = answers[args.filter((arg) => arg !== '-z').join(' ')];
      if (answer === undefined) throw new Error(`unexpected git call: ${args.join(' ')}`);
      return answer;
    },
  }), 0);
});

test('arch zones come from the arch:check script, an unparsable script answers null', () => {
  const parsed = parseArchScript(pkg.scripts['arch:check']);
  assert.deepEqual(parsed.zones, ['core', 'services', 'contracts', 'tools', 'web', 'app', 'controllers', 'components', 'docs/run-model']);
  assert.deepEqual(parsed.inputs, ['.dependency-cruiser.cjs', 'tools/arch/baseline.json', 'package.json']);
  assert.equal(parseArchScript('node tools/arch/arch-check.mjs core'), null);
  assert.equal(parseArchScript(undefined), null);
});

test('plan: a prose-only change no suite names skips every step, each with its reason', () => {
  const planned = plan(['docs/overview.md', 'assets/logo.png']);
  for (const step of ['tsc', 'arch', 'jest', 'node']) {
    assert.match(planned[step].skip ?? '', /\S/, `${step} must carry a skip reason`);
  }
  assert.match(planned.tsc.skip, /no TypeScript, JavaScript or JSON file changed/);
  assert.match(planned.arch.skip, /no changed file in an arch:check zone/);
});

test('plan: a component change runs every step — jest the suites importing it directly, node the wider set', () => {
  const planned = plan(['components/card.tsx']);
  assert.equal(planned.tsc.skip, undefined);
  assert.equal(planned.arch.skip, undefined);
  assert.deepEqual(planned.jest, { tests: ['test/render.test.tsx'] });
  assert.deepEqual(planned.node, { tests: ['test/card.test.ts', 'tools/x/guard.test.mjs'] });
});

test('plan: CHECK_FAST_JEST=related hands jest the changed files for the exact graph', () => {
  assert.deepEqual(plan(['components/card.tsx'], 'related').jest, { related: ['components/card.tsx'] });
});

test('plan: no direct jest importer skips jest and names the way to the full graph', () => {
  assert.match(plan(['core/model.ts']).jest.skip, /no jest suite imports a changed file directly — CHECK_FAST_JEST=related/);
});

test('plan: a file outside every zone skips arch, the gate own inputs do not', () => {
  assert.match(plan(['supabase/functions/x.ts']).arch.skip, /no changed file in an arch:check zone/);
  assert.equal(plan(['.dependency-cruiser.cjs']).arch.skip, undefined);
});

test('plan: only deleted code files — jest says why it cannot relate them', () => {
  const planned = plan([{ path: 'services/api.ts', deleted: true }]);
  assert.equal(planned.tsc.skip, undefined);
  assert.match(planned.jest.skip, /only deleted code files/);
});

test('npm scripts run without a shell under npm, through the shell otherwise', () => {
  assert.deepEqual(npmRun('typecheck', { npm_execpath: '/npm/cli.js' }), { file: process.execPath, args: ['/npm/cli.js', 'run', 'typecheck', '--silent'] });
  assert.deepEqual(npmRun('typecheck', {}), { file: 'npm', args: ['run', 'typecheck', '--silent'], options: { shell: true } });
});

test('runCommand captures stdout and stderr and reports the exit status', async () => {
  const node = (script) => ({ file: process.execPath, args: ['-e', script] });
  const passed = await runCommand(node('console.log("out"); console.error("err");'), root);
  assert.equal(passed.status, 0);
  assert.match(passed.output.join(''), /out[\s\S]*err/);
  assert.equal((await runCommand(node('process.exit(3)'), root)).status, 3);
  const missing = await runCommand({ file: 'kudy-no-such-binary', args: [] }, root);
  assert.equal(missing.status, null);
  assert.match(missing.output.join(''), /ENOENT/);
});

test('runCommand reports the signal that ended a runner by name', async () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  const killed = runCommand({ file: 'x', args: [] }, root, () => child);
  child.emit('close', null, 'SIGTERM');
  assert.deepEqual(await killed, { status: null, signal: 'SIGTERM', output: [] });
});

const jestCommandsOf = (planned) => buildSteps(planned, { env: {}, flags: ['--test-timeout=60000'], jestCli: '/jest/bin/jest.js' })
  .find((step) => step.id === 'jest').commands();

test('steps: jest runs the selected suites by path; related mode passes the changed files to --findRelatedTests', () => {
  const [direct] = jestCommandsOf(plan(['components/card.tsx']));
  assert.equal(direct.file, process.execPath);
  assert.deepEqual(direct.args, ['/jest/bin/jest.js', '--config', 'jest.config.js', '--runTestsByPath', 'test/render.test.tsx']);
  assert.deepEqual(direct.listed, ['test/render.test.tsx']);

  const [related] = jestCommandsOf(plan(['components/card.tsx'], 'related'));
  assert.deepEqual(related.args, ['/jest/bin/jest.js', '--config', 'jest.config.js', '--findRelatedTests', '--passWithNoTests', 'components/card.tsx']);
});

test('steps: a change set too long for one command line runs every jest suite, node chunks its files', () => {
  const long = plan(['components/card.tsx'], 'related');
  long.jest.related = Array.from({ length: 900 }, (_, index) => `components/very-long-directory-name/file-number-${index}.component.tsx`);
  const steps = buildSteps(long, { env: {}, flags: ['--test-timeout=60000'], jestCli: '/jest/bin/jest.js' });
  const jestCommands = steps.find((step) => step.id === 'jest').commands();
  assert.match(jestCommands[0].label, /running every suite/);
  assert.deepEqual(jestCommands[0].args, ['/jest/bin/jest.js', '--config', 'jest.config.js']);

  const nodeCommands = steps.find((step) => step.id === 'node').commands();
  assert.deepEqual(nodeCommands[0].args.slice(0, 2), ['--test', '--test-timeout=60000']);
  // each file costs its length plus the quoting overhead of a command line
  assert.deepEqual(chunkByBudget(['aaaa', 'bb', 'cc'], 13), [['aaaa', 'bb'], ['cc']]);
  assert.deepEqual(chunkByBudget(['aaaa', 'bb', 'cc'], 8), [['aaaa'], ['bb'], ['cc']]);
});

const recorder = () => {
  const lines = [];
  return { lines, log: (line) => lines.push(line), logError: (line) => lines.push(line) };
};
// A command runner for the orchestration tests: records the commands, lets
// each one overlap the others of its wave, answers with a fixed status.
const stepName = (command) => {
  if (command.args.includes('--findRelatedTests')) return 'jest';
  if (command.args.includes('--test')) return 'node';
  return command.args[1]; // npm run <script> [--silent]
};
const runner = (status = 0, output = []) => {
  const calls = [];
  const order = [];
  return {
    calls,
    order,
    run: async (command) => {
      calls.push(command);
      order.push(`start ${stepName(command)}`);
      await new Promise((resolve) => setImmediate(resolve));
      order.push(`end ${stepName(command)}`);
      return { status: typeof status === 'function' ? status(command.args) : status, output };
    },
  };
};
const LS_SOURCES = 'ls-files --cached --others --exclude-standard';
const changeAnswers = (headDiff) => ({
  'merge-base origin/main HEAD': SHA,
  [`diff --name-only ${SHA} HEAD`]: '',
  'diff --name-only HEAD': headDiff,
  'ls-files --others --exclude-standard': '',
});
// main reads the sources from disk, so the scenarios use a committed node suite.
const SUITE = 'tools/ci/test-discovery.test.mjs';
const componentScenario = (options) => main({
  // related mode keeps jest in the scenario: a .mjs suite has no direct importer
  cwd: root, exists: () => true, env: { CHECK_FAST_JEST: 'related' }, baseline: null, ...options,
  git: gitStub({ ...changeAnswers(`${SUITE}\0`), [LS_SOURCES]: `${SUITE}\0` }),
});

test('run: a prose-only change runs nothing and says so', async () => {
  const out = recorder();
  const run = runner();
  const code = await main({
    cwd: root, exists: () => true, env: {}, baseline: null, ...out, run: run.run,
    git: gitStub({ ...changeAnswers('docs/overview.md\0'), [LS_SOURCES]: 'test/model.test.ts\0' }),
  });
  assert.equal(code, 0);
  assert.equal(run.calls.length, 0);
  for (const step of ['tsc', 'arch', 'jest', 'node']) assert.ok(out.lines.includes(`SKIP [${step}] ${plan(['docs/overview.md'])[step].skip}`));
  assert.match(out.lines.at(-1), /^check:fast: OK — 0 step\(s\) green, 4 skipped, [\d.]+ s — a loop, not the gate/);
});

test('run: the two checks overlap; each runner starts alone after the previous step', async () => {
  const out = recorder();
  const run = runner();
  assert.equal(await componentScenario({ run: run.run, ...out }), 0);
  assert.deepEqual(WAVES, [['tsc', 'arch'], ['jest'], ['node']]);
  assert.ok(run.order.indexOf('start arch:check') < run.order.indexOf('end typecheck'), 'arch starts while tsc still runs');
  assert.ok(run.order.indexOf('end arch:check') < run.order.indexOf('start jest'), 'jest starts after both checks');
  assert.ok(run.order.indexOf('end jest') < run.order.indexOf('start node'), 'node starts after jest');
});

test('run: a failing step prints its whole output by name; the independent steps still run', async () => {
  const out = recorder();
  const run = runner((args) => (args.includes('--findRelatedTests') ? 1 : 0), ['suite output line']);
  const code = await componentScenario({ run: run.run, ...out });
  assert.equal(code, 1);
  assert.deepEqual(run.calls.map(stepName), ['typecheck', 'arch:check', 'jest', 'node']);
  assert.ok(out.lines.some((line) => /^FAIL \[jest\] exit 1 — [\d.]+ s$/.test(line)));
  assert.ok(out.lines.includes('suite output line'));
  assert.match(out.lines.at(-1), /^check:fast: FAIL — jest \(1 of 4 step\(s\)\) in [\d.]+ s$/);
  assert.ok(!out.lines.some((line) => line.includes(BASELINE_FILE)), 'the host baseline is a node --test concern — a failing jest step names no baseline');
});

test('run: a failing node step names the host baseline after the output that explains the failure', async () => {
  const out = recorder();
  const run = runner((args) => (args.includes('--test') ? 1 : 0), ['suite output line']);
  assert.equal(await componentScenario({ run: run.run, ...out }), 1);
  assert.ok(out.lines.some((line) => /^FAIL \[node\] exit 1 — [\d.]+ s$/.test(line)));
  const hint = out.lines.findIndex((line) => line.includes(`belongs in ${BASELINE_FILE}`));
  assert.ok(hint > out.lines.indexOf('suite output line'), 'the hint follows the failing suite output');
  assert.match(out.lines.at(-1), /^check:fast: FAIL — node \(1 of 4 step\(s\)\) in [\d.]+ s$/);
});

// issue #583: the guard suites read documents with fs — AGENTS.md, the agent
// rules, the setup guide — so a changed document must reach the literal scan
// although it is no code file and carries no import graph. The sources here
// come from disk, so the scenario owns a small tree of its own.
test('run: a changed document runs the guard suites that name it — tsc, arch:check and jest still skip (#583)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-fast-document-'));
  try {
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      scripts: { typecheck: 'tsc --noEmit', 'arch:check': pkg.scripts['arch:check'], test: 'node --test "test/*.test.mjs"' },
    }));
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# Agent instructions\n');
    fs.mkdirSync(path.join(dir, 'test'));
    fs.writeFileSync(path.join(dir, 'test', 'guard.test.mjs'), 'import { readFileSync } from "node:fs";\nconst rules = readFileSync("AGENTS.md", "utf8");\n');
    fs.writeFileSync(path.join(dir, 'test', 'other.test.mjs'), 'export const x = 1;\n');
    const out = recorder();
    const run = runner();
    const code = await main({
      cwd: dir, exists: () => true, env: {}, baseline: null, ...out, run: run.run,
      git: gitStub({ ...changeAnswers('AGENTS.md\0'), [LS_SOURCES]: 'test/guard.test.mjs\0test/other.test.mjs\0' }),
    });
    assert.equal(code, 0);
    for (const step of ['tsc', 'arch', 'jest']) {
      assert.ok(out.lines.includes(`SKIP [${step}] ${plan(['AGENTS.md'])[step].skip}`), `${step} skips with its reason`);
    }
    assert.deepEqual(run.calls.filter((call) => stepName(call) === 'node').flatMap((call) => call.listed),
      ['test/guard.test.mjs'], 'the suite that names the document runs; the other one does not');
    assert.ok(!out.lines.some((line) => /^SKIP \[node\]/.test(line)), 'the node step is no skip');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// issue #585: --passWithNoTests keeps the exit at 0 when --findRelatedTests
// relates no suite; the step started, no suite ran.
test('run: related mode that relates no suite is a skip with its reason, never a green jest step', async () => {
  const outputs = (jestOutput) => async (command) => ({ status: 0, output: command.args.includes('--findRelatedTests') ? jestOutput : [] });
  const empty = recorder();
  assert.equal(await componentScenario({ run: outputs(['No tests found, exiting with code 0\n']), ...empty }), 0);
  assert.ok(empty.lines.includes('SKIP [jest] jest relates no suite to a changed file (--findRelatedTests)'));
  assert.ok(!empty.lines.some((line) => /^ok   \[jest\]/.test(line)), 'no suite ran, so jest is not green');
  assert.match(empty.lines.at(-1), /^check:fast: OK — 3 step\(s\) green, 1 skipped, [\d.]+ s — a loop, not the gate/);

  const ran = recorder();
  assert.equal(await componentScenario({ run: outputs(['PASS test/a.test.tsx\n']), ...ran }), 0);
  assert.ok(ran.lines.includes('ok   [jest] 0.0 s'), 'a jest run that executed suites stays green');
});

test('run: a runner ended by a signal fails by that name', async () => {
  const out = recorder();
  const run = {
    run: async (command) => (command.args.includes('--findRelatedTests')
      ? { status: null, signal: 'SIGTERM', output: [] }
      : { status: 0, signal: null, output: [] }),
  };
  assert.equal(await componentScenario({ run: run.run, ...out }), 1);
  assert.ok(out.lines.some((line) => /^FAIL \[jest\] signal SIGTERM — [\d.]+ s$/.test(line)));
  assert.ok(!out.lines.some((line) => /could not start/.test(line)), 'a killed runner did start');
});

test('run: a passed step keeps the tail of its output and says how much was cut', async () => {
  const out = recorder();
  // a stream arrives as newline-terminated chunks
  const lines = Array.from({ length: 15 }, (_, index) => `line ${index + 1}\n`);
  assert.equal(await componentScenario({ run: async () => ({ status: 0, output: lines }), ...out }), 0);
  for (const step of ['tsc', 'arch', 'jest', 'node']) assert.ok(out.lines.includes(`ok   [${step}] 0.0 s`));
  assert.ok(out.lines.includes('      … last 10 of 15 output lines'));
  assert.ok(out.lines.includes('      line 15'));
  assert.ok(!out.lines.includes('      line 5'));
});

test('run: no change is a clean exit, an unreadable base exits 2 before anything runs', async () => {
  const clean = recorder();
  const run = runner();
  assert.equal(await main({
    cwd: root, exists: () => true, env: {}, baseline: null, ...clean, run: run.run, git: gitStub(changeAnswers('')),
  }), 0);
  assert.match(clean.lines.at(-1), /^check:fast: OK — no changed files relative to origin\/main \(base ccccccc\)$/);
  assert.equal(run.calls.length, 0);

  const broken = recorder();
  assert.equal(await main({ cwd: root, env: {}, baseline: null, ...broken, run: run.run, git: gitStub({}) }), 2);
  assert.match(broken.lines.at(-1), /^check:fast: FAIL — cannot resolve the merge base with origin\/main/);
  assert.equal(run.calls.length, 0);
});

// issue #641: the citation guard judges against KUDY_MAX_ISSUE_NUMBER and
// falls back to a stale snapshot without it, failing on a tree CI passes.
const CITATIONS = 'test/issue-citations.mjs';
const citationScenario = (options) => main({
  cwd: root, exists: () => true, env: {}, baseline: null, ...options,
  git: gitStub({ ...changeAnswers(`${CITATIONS}\0`), [LS_SOURCES]: `${CITATIONS}\0${CITATION_GUARD}\0` }),
});
const nodeCommandOf = (run) => run.calls.find((call) => stepName(call) === 'node');

test('run: the citation guard gets the resolved ceiling, and the log says which (#641)', async () => {
  const out = recorder();
  const run = runner();
  const ceiling = () => ({ value: '990', notes: ['ceiling note'] });
  assert.equal(await citationScenario({ run: run.run, ceiling, ...out }), 0);
  assert.deepEqual(nodeCommandOf(run).listed, [CITATION_GUARD]);
  assert.equal(nodeCommandOf(run).options.env.KUDY_MAX_ISSUE_NUMBER, '990');
  assert.ok(out.lines.includes('NOTE [node] ceiling note'));
  assert.match(fs.readFileSync(path.join(root, CITATION_GUARD), 'utf8'), /KUDY_MAX_ISSUE_NUMBER/, 'the pinned path is still the suite that reads the ceiling');
});

test('run: a caller-set ceiling wins with a mismatch warning; offline leaves the guard its snapshot (#641)', async () => {
  const resolving = (resolveLive) => (options) => issueCeiling({ ...options, resolveLive });
  const drifted = recorder();
  const run = runner();
  assert.equal(await citationScenario({ run: run.run, env: { KUDY_MAX_ISSUE_NUMBER: '980' }, ceiling: resolving(() => '990'), ...drifted }), 0);
  assert.equal(nodeCommandOf(run).options.env.KUDY_MAX_ISSUE_NUMBER, '980');
  assert.ok(drifted.lines.some((line) => /^NOTE \[node\] WARNING: KUDY_MAX_ISSUE_NUMBER=980 .* the CI tests job sees 990/.test(line)));

  const previous = process.env.KUDY_MAX_ISSUE_NUMBER;
  delete process.env.KUDY_MAX_ISSUE_NUMBER;
  try {
    const offline = recorder();
    const unresolved = runner();
    const down = () => { throw new Error('gh is down'); };
    assert.equal(await citationScenario({ run: unresolved.run, ceiling: resolving(down), ...offline }), 0);
    assert.equal(nodeCommandOf(unresolved).options, undefined);
    assert.ok(offline.lines.some((line) => /\(gh is down\) — the citation guard falls back to the offline baseline snapshot/.test(line)));
  } finally {
    if (previous !== undefined) process.env.KUDY_MAX_ISSUE_NUMBER = previous;
  }
});

test('run: without the citation guard in the selection nothing asks GitHub (#641)', async () => {
  const ceiling = () => assert.fail('the ceiling must not be resolved');
  assert.equal(await componentScenario({ run: runner().run, ceiling }), 0);
});

test('host baseline: comments, blank lines and Windows separators', () => {
  assert.equal(BASELINE_FILE, '.scratch/check-fast-baseline.txt');
  assert.deepEqual(parseBaseline(`# host-broken\r\n\r\n a\\b.test.mjs \r\nc/d.test.mjs\n`), ['a/b.test.mjs', 'c/d.test.mjs']);
  // The line above is green on Windows whatever the code does — the host's
  // separator is `\` there — so the tool is also held to the rule CI on Linux
  // caught (PR #582): a repo path never goes through the host's separator.
  const tool = fs.readFileSync(path.join(root, 'tools/ci/check-fast.mjs'), 'utf8');
  assert.ok(!/path\.sep/.test(tool), 'check-fast.mjs must not use path.sep — git prints `/`, a Windows-written baseline names a backslash, on every host');
  assert.deepEqual(partitionBaseline(['a.test.mjs', 'b.test.mjs'], ['b.test.mjs']), { tests: ['a.test.mjs'], known: ['b.test.mjs'] });
});

test('host baseline: a listed suite is named and not run — never reported green, never failing the loop', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-fast-baseline-'));
  try {
    const file = path.join(dir, 'baseline.txt');
    fs.writeFileSync(file, `# broken on this host\r\n${SUITE}\r\n`);
    const out = recorder();
    const run = runner();
    assert.equal(await componentScenario({ run: run.run, baseline: file, ...out }), 0);
    assert.ok(!run.calls.some((call) => stepName(call) === 'node'), 'a listed suite must not run');
    assert.ok(out.lines.includes(`SKIP [node] ${SUITE} — on the host baseline (${BASELINE_FILE}); remove the line once it passes here`));
    assert.match(out.lines.at(-1), /^check:fast: OK — 3 step\(s\) green, 1 skipped, [\d.]+ s — a loop, not the gate/);

    // a line that names nothing selected changes nothing
    fs.writeFileSync(file, 'test/not-selected.test.mjs\n');
    const untouched = runner();
    assert.equal(await componentScenario({ run: untouched.run, baseline: file }), 0);
    assert.deepEqual(untouched.calls.map(stepName), ['typecheck', 'arch:check', 'jest', 'node']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// `npm run check:fast` is the entry the docs name; a dropped or renamed
// script leaves the docs pointing at nothing.
test('wiring: package.json exposes check:fast over the committed runner', () => {
  assert.equal(pkg.scripts['check:fast'], 'node tools/ci/check-fast.mjs');
  assert.ok(fs.existsSync(path.join(root, 'tools/ci/check-fast.mjs')));
});

test('wiring: every tsc pass of npm run typecheck is incremental', () => {
  const everyPassIsIncremental = (script) => script.split('&&').every((part) => /\btsc --noEmit\b.*\s--incremental(\s|$)/.test(part));
  assert.ok(pkg.scripts.typecheck.split('&&').length >= 3, 'the typecheck passes are pinned here so the guard keeps counting them');
  assert.ok(everyPassIsIncremental(pkg.scripts.typecheck));
  assert.equal(everyPassIsIncremental(pkg.scripts.typecheck.replace(' --incremental', '')), false, 'dropping one --incremental must fail the guard');
});

test('wiring: the tsbuildinfo files of all three projects stay outside git', () => {
  for (const file of ['tsconfig.tsbuildinfo', 'services/tsconfig.tsbuildinfo', 'core/tsconfig.tsbuildinfo']) {
    execFileSync('git', ['check-ignore', '-q', file], { cwd: root });
  }
});

// jest.config.js sizes its pool when it loads, so the guard loads the real
// file under stubbed memory readings.
const require = createRequire(import.meta.url);
const loadJestConfig = ({ freeBytes, parallelism, turbo = false }) => {
  const os = require('node:os');
  const originals = { freemem: os.freemem, availableParallelism: os.availableParallelism };
  const previousTurbo = process.env.TURBO_HASH;
  const previousTz = process.env.TZ;
  const configPath = require.resolve('../../jest.config.js');
  try {
    os.freemem = () => freeBytes;
    os.availableParallelism = () => parallelism;
    if (turbo) process.env.TURBO_HASH = '1';
    else delete process.env.TURBO_HASH;
    delete require.cache[configPath];
    return require(configPath);
  } finally {
    Object.assign(os, originals);
    if (previousTurbo === undefined) delete process.env.TURBO_HASH;
    else process.env.TURBO_HASH = previousTurbo;
    if (previousTz === undefined) delete process.env.TZ;
    else process.env.TZ = previousTz;
    delete require.cache[configPath];
  }
};
const GB = 1024 ** 3;

test('wiring: the jest pool is capped by the memory the host can spare; a roomy host keeps the default', () => {
  assert.equal(loadJestConfig({ freeBytes: 7 * GB, parallelism: 8 }).maxWorkers, 4);
  assert.equal(loadJestConfig({ freeBytes: 1 * GB, parallelism: 8 }).maxWorkers, 1);
  assert.equal(loadJestConfig({ freeBytes: 64 * GB, parallelism: 4 }).maxWorkers, 3);
  assert.equal(loadJestConfig({ freeBytes: 7 * GB, parallelism: 8, turbo: true }).maxWorkers, undefined, 'under Turbo the preset single-worker cap stays in force');
  assert.match(loadJestConfig({ freeBytes: 64 * GB, parallelism: 4 }).workerIdleMemoryLimit, /^\d+(?:MB|GB)$/);
});

test('wiring: node --test keeps the flags of the npm test runner part', () => {
  const flags = nodeTestFlags(pkg.scripts.test);
  assert.ok(flags.includes('--experimental-strip-types'), 'a selected .ts suite needs the strip-types flag');
  const nodePart = pkg.scripts.test.split('&&')[0];
  for (const flag of flags) assert.ok(nodePart.split(/\s+/).includes(flag));
  const diagnostics = ['x'];
  assert.deepEqual(nodeTestFlags('', diagnostics), []);
  assert.deepEqual(diagnostics, ['x', 'package.json has no test script']);
});

test('wiring: AGENTS.md names check:fast as the first command and keeps the full checks before a PR', () => {
  const agents = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.equal(agents.match(/npm (?:run [\w:-]+|test)/)[0], 'npm run check:fast');
  assert.ok(agents.indexOf('npm run check:fast') < agents.indexOf('npm test'));
});

// issue #584: every other test calls main() in this process, so none of them
// notices the entry line losing its exit code. Agents and CI run the command.
test('cli: an unreadable base exits 2 and names the reason on stderr (#584)', () => {
  const run = spawnSync(process.execPath, [path.join(root, 'tools/ci/check-fast.mjs')], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, CHECK_FAST_BASE: 'no-such-ref-check-fast' },
  });
  assert.equal(run.status, 2, `stderr: ${run.stderr}`);
  assert.match(run.stderr, /check:fast: FAIL — cannot resolve the merge base with no-such-ref-check-fast/);
});
