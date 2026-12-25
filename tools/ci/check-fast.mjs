// Fast local loop — `npm run check:fast`: the seconds-scale answer to "did I
// break something?" for an edit-check cycle. The full checks stay the gate
// (AGENTS.md); this runs only what a change can reach:
//
//   changed files vs origin/main → incremental tsc (npm run typecheck)
//                                  → arch:check (a cruised zone or the gate's own inputs)
//                                  → jest over the suites that import a changed file directly
//                                    (CHECK_FAST_JEST=related: --findRelatedTests, the whole graph)
//                                  → node --test over the suites that import a changed file
//                                    transitively or name its path — a changed
//                                    document counts too
//
// The selection is static: relative import specifiers resolved lexically over
// the committed and untracked sources, plus path literals for the guards that
// read sources with fs. A suite that reaches a change in a way the scan cannot
// see is missed by design — every skip is printed with its reason, and nothing
// is reported green that was not run.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { issueCeiling } from './ci-local.mjs';
import { TEST_FILE_PATTERN, nodeTestFlags } from './test-discovery.mjs';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// TypeScript, JavaScript and the JSON modules they import: what tsc, jest and
// the import graph can see. A change outside them (prose, images) skips the
// type check and jest; arch:check still runs for its zones, and the node
// suites that name the changed path still run.
const CODE_FILE = /\.(?:[mc]?[jt]sx?|json)$/;
const IMPORTING_FILE = /\.[mc]?[jt]sx?$/;
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];
// Windows caps a command line at 32 767 characters; stay well under it.
const ARGUMENT_BUDGET = 30000;
// Lines of a passed step's output that stay visible (the runners print their
// summaries last); a failed step prints everything.
const PASS_TAIL_LINES = 10;
// The suite that judges citations against KUDY_MAX_ISSUE_NUMBER. Without the
// variable it falls back to a stale snapshot and fails a tree CI passes (#641).
export const CITATION_GUARD = 'test/product-zone-hygiene.test.mjs';

// The steps run in three waves: the two single-process checks side by side,
// then each runner alone. Every step starts whatever the earlier ones report —
// one loop shows every failure — while no runner shares the CPU with another:
// node --test fans out to one process per core and starves a jest beside it
// (measured: a related-tests run went from 6 s to 38 s next to a wide node
// selection).
export const WAVES = [['tsc', 'arch'], ['jest'], ['node']];

// The three specifier shapes of the repo's modules (the tools/arch-surface
// extraction idiom) plus the CommonJS and jest.mock call forms.
const SPECIFIER_PATTERNS = [
  /\bfrom\s*["']([^"']+)["']/g,
  /\bimport\s*\(?\s*["']([^"']+)["']/g,
  /\b(?:require|require\.resolve|jest\.(?:requireActual|requireMock|mock|doMock|unmock|doUnmock))\(\s*["']([^"']+)["']/g,
];

// Both separators, on every platform: git prints `/`, a baseline file written
// on Windows names `\`, and the host's own separator API honors only the host.
const toRepoPath = (file) => file.replace(/\\/g, '/');
const reason = (error) => String(error?.stderr ?? '').trim() || String(error?.message ?? error);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function gitPaths(git, cwd, args) {
  return git('git', [...args, '-z'], { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter(Boolean)
    .map(toRepoPath);
}

// The change set an agent needs checked: the branch's commits since it left
// the base ref (origin/main unless CHECK_FAST_BASE names another branch the
// work grows from), plus everything not committed yet — staged, unstaged and
// untracked new files. Deleted files stay in the set (a suite may still name
// them); an unreadable change set is an error, never an empty one.
export function changedFiles({ git = execFileSync, cwd = process.cwd(), exists = fs.existsSync, baseRef = 'origin/main' } = {}) {
  let base;
  try {
    base = git('git', ['merge-base', baseRef, 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  } catch (error) {
    return { error: `cannot resolve the merge base with ${baseRef} — run \`git fetch origin\` on a branch that has it: ${reason(error)}` };
  }
  try {
    const paths = new Set([
      ...gitPaths(git, cwd, ['diff', '--name-only', base, 'HEAD']),
      ...gitPaths(git, cwd, ['diff', '--name-only', 'HEAD']),
      ...gitPaths(git, cwd, ['ls-files', '--others', '--exclude-standard']),
    ]);
    const files = [...paths].sort().map((file) => ({ path: file, deleted: !exists(path.join(cwd, file)) }));
    return { base, files };
  } catch (error) {
    return { error: `git failed while listing the change set: ${reason(error)}` };
  }
}

// The zones and the gate's own inputs, read from the arch:check script so the
// script stays the single owner of its zone list (implementation-rules 2).
// null when the script has no `--config <file> --baseline <file> <zones…>` shape.
export function parseArchScript(script) {
  if (typeof script !== 'string') return null;
  const tokens = script.trim().split(/\s+/);
  const valueAfter = (flag) => {
    const index = tokens.indexOf(flag);
    return index === -1 ? null : tokens[index + 1] ?? null;
  };
  const config = valueAfter('--config');
  const baseline = valueAfter('--baseline');
  // The zone list is everything after the baseline file.
  const zones = tokens.slice(tokens.indexOf('--baseline') + 2).filter((token) => !token.startsWith('--'));
  if (!config || !baseline || zones.length === 0) return null;
  return { zones, inputs: [config, baseline, 'package.json'] };
}

function importSpecifiers(source) {
  const found = new Set();
  for (const pattern of SPECIFIER_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      if (match[1].startsWith('.')) found.add(match[1]);
    }
  }
  return [...found];
}

// Lexical resolution of a relative specifier: extensionless, with the
// explicit TypeScript extension, and the `.js` spelling that names a `.ts`
// file. Matches against the repository file list, so no filesystem access is
// needed and untracked new files resolve too.
function resolveRelative(importer, specifier, files) {
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(importer), specifier));
  const stem = target.replace(/\.[mc]?jsx?$/, '');
  const candidates = [
    target,
    ...SOURCE_EXTENSIONS.map((extension) => stem + extension),
    ...SOURCE_EXTENSIONS.map((extension) => `${target}/index${extension}`),
  ];
  return candidates.find((candidate) => files.has(candidate)) ?? null;
}

// A path literal inside a test: the repo-relative path or the bare file name,
// not as a part of a longer name (`city-model.ts` does not name `model.ts`).
const literalPattern = (token) => new RegExp(`(?<![A-Za-z0-9_.$-])${escapeRegExp(token)}(?![A-Za-z0-9_$-])`);

// The reverse import graph over every code file of the working tree:
// target → the files importing it. Built once; both runners select from it.
export function buildImportGraph(files, readSource) {
  const all = new Set(files);
  const texts = new Map();
  const text = (file) => {
    if (!texts.has(file)) texts.set(file, readSource(file));
    return texts.get(file);
  };
  const importers = new Map();
  for (const file of files) {
    if (!IMPORTING_FILE.test(file)) continue;
    const body = text(file);
    if (body === null) continue;
    for (const specifier of importSpecifiers(body)) {
      const target = resolveRelative(file, specifier, all);
      if (target === null) continue;
      if (!importers.has(target)) importers.set(target, []);
      importers.get(target).push(file);
    }
  }
  return { importers, text };
}

// jest owns the .tsx suites (node --test cannot strip tsx).
const isJestSuite = (file) => TEST_FILE_PATTERN.test(file) && /\.tsx$/.test(file);

// The jest suites that import a changed file directly, plus the changed
// suites. Shared render helpers import every screen, so --findRelatedTests
// can reach many indirect suites. In the 2026-12-05 measurement for
// components/walk-progress.tsx (PR #582), it selected more than half
// (31 of 58 suites) and ran in 53–55 s.
// CHECK_FAST_JEST=related asks for that exact set instead.
export function selectJestTests({ changed, importers }) {
  const direct = [...changed, ...changed.flatMap((file) => importers.get(file) ?? [])];
  return [...new Set(direct.filter(isJestSuite))].sort();
}

// The node --test suites a change can reach: the changed suites themselves,
// the suites that transitively import a changed file, and the guard suites
// that name a changed path. `changed` is every changed path, a document as
// well as a source — guards read AGENTS.md and docs with fs — while `files`
// is every code file of the working tree and carries the import graph.
export function selectNodeTests({ changed, files, importers, text }) {
  const all = new Set(files);
  const tests = files.filter((file) => TEST_FILE_PATTERN.test(file) && !isJestSuite(file)).sort();

  // Every file that reaches a changed file through imports, tests included.
  const reached = new Set();
  const queue = changed.filter((file) => all.has(file));
  for (let index = 0; index < queue.length; index++) {
    for (const importer of importers.get(queue[index]) ?? []) {
      if (!reached.has(importer)) {
        reached.add(importer);
        queue.push(importer);
      }
    }
  }

  const literals = [...new Set(changed.flatMap((file) => [file, path.posix.basename(file)]))]
    .filter((token) => token !== '')
    .map((token) => literalPattern(token));
  return tests.filter((test) => changed.includes(test) || reached.has(test)
    || literals.some((literal) => literal.test(text(test) ?? '')));
}

export function planChecks({ files, arch, sources, importers, text, jestMode = 'direct' }) {
  const paths = files.map((file) => file.path);
  const code = paths.filter((file) => CODE_FILE.test(file));
  const presentCode = files.filter((file) => !file.deleted && CODE_FILE.test(file.path)).map((file) => file.path);
  const noCode = 'no TypeScript, JavaScript or JSON file changed';
  const archNeeded = paths.some((file) => arch.inputs.includes(file) || arch.zones.some((zone) => file.startsWith(`${zone}/`)));
  const tests = selectNodeTests({ changed: paths, files: sources, importers, text });
  const suites = jestMode === 'related' ? null : selectJestTests({ changed: code, importers });
  const jestSkip = code.length === 0 ? noCode
    : presentCode.length === 0 ? 'only deleted code files — jest cannot relate a removed file; tsc reports the broken imports'
    : suites !== null && suites.length === 0
      ? 'no jest suite imports a changed file directly — CHECK_FAST_JEST=related also runs the suites that reach it through the module graph'
      : undefined;
  return {
    tsc: code.length > 0 ? {} : { skip: noCode },
    arch: archNeeded ? {} : { skip: 'no changed file in an arch:check zone' },
    jest: jestSkip !== undefined ? { skip: jestSkip } : { [suites === null ? 'related' : 'tests']: suites ?? presentCode },
    node: tests.length > 0 ? { tests } : { skip: 'no node --test suite imports or names a changed file' },
  };
}

// Splits a file list into command lines Windows accepts.
export function chunkByBudget(files, budget = ARGUMENT_BUDGET) {
  const chunks = [[]];
  let used = 0;
  for (const file of files) {
    if (used + file.length + 3 > budget && chunks[chunks.length - 1].length > 0) {
      chunks.push([]);
      used = 0;
    }
    chunks[chunks.length - 1].push(file);
    used += file.length + 3;
  }
  return chunks;
}

// The host baseline (.scratch/check-fast-baseline.txt, gitignored, one test
// file per line, `#` starts a comment): suites that fail on this machine for
// reasons no change can fix — the Linux-only Android runner suites on the
// Windows host, for example. The loop does not run them and says so; it never
// reports them green.
export const BASELINE_FILE = '.scratch/check-fast-baseline.txt';

export function parseBaseline(text) {
  return text.split(/\r?\n/).map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map(toRepoPath);
}

export function partitionBaseline(tests, baseline) {
  const listed = new Set(baseline);
  return { tests: tests.filter((file) => !listed.has(file)), known: tests.filter((file) => listed.has(file)) };
}

function readBaseline(fullPath) {
  try {
    return parseBaseline(fs.readFileSync(fullPath, 'utf8'));
  } catch {
    return [];
  }
}

// `npm run <script>` without a shell when npm started this process (it
// exports its own CLI path); the shell form is the fallback for a direct run.
// --silent drops npm's own banner so a step shows the tool's output alone.
export function npmRun(script, env) {
  const cli = env.npm_execpath;
  return cli
    ? { file: process.execPath, args: [cli, 'run', script, '--silent'] }
    : { file: 'npm', args: ['run', script, '--silent'], options: { shell: true } };
}

function readSourceFile(fullPath) {
  try {
    return fs.readFileSync(fullPath, 'utf8');
  } catch {
    return null;
  }
}

// The step list for a plan. Each step maps to the commands it runs — node
// --test chunks its files, and a jest change set too long for one command
// line falls back to every suite instead of a truncated selection.
export function buildSteps(plan, { env = process.env, flags, jestCli, nodeEnv }) {
  const single = (id, label, command) => ({ id, skip: plan[id].skip, commands: () => [{ label, ...command }] });
  const jestArgs = [jestCli, '--config', 'jest.config.js'];
  return [
    single('tsc', 'npm run typecheck', npmRun('typecheck', env)),
    single('arch', 'npm run arch:check', npmRun('arch:check', env)),
    {
      id: 'jest',
      skip: plan.jest.skip,
      commands: () => {
        const suites = plan.jest.tests;
        if (suites !== undefined) {
          return chunkByBudget(suites).map((chunk) => ({
            label: `jest --runTestsByPath (${chunk.length} suite(s) import a changed file directly)`,
            file: process.execPath,
            args: [...jestArgs, '--runTestsByPath', ...chunk],
            listed: chunk,
          }));
        }
        const files = plan.jest.related;
        if (chunkByBudget(files).length > 1) {
          return [{ label: `jest — ${files.length} related file(s) exceed one command line, running every suite`, file: process.execPath, args: jestArgs }];
        }
        return [{
          label: `jest --findRelatedTests (${files.length} file(s))`,
          file: process.execPath,
          args: [...jestArgs, '--findRelatedTests', '--passWithNoTests', ...files],
        }];
      },
    },
    {
      id: 'node',
      skip: plan.node.skip,
      commands: () => chunkByBudget(plan.node.tests).map((chunk) => ({
        label: `node --test (${chunk.length} test file(s))`, file: process.execPath, args: ['--test', ...flags, ...chunk],
        listed: chunk,
        ...(nodeEnv && { options: { env: nodeEnv } }),
      })),
    },
  ];
}

// One command with its captured output: the steps of a wave run side by
// side and each prints as one block. status is null when the command could
// not start at all or when a signal ended it — signal then names it.
export function runCommand(command, cwd, spawnChild = spawn) {
  return new Promise((resolve) => {
    const child = spawnChild(command.file, command.args, { cwd, ...(command.options ?? {}) });
    const output = [];
    const collect = (chunk) => output.push(chunk.toString());
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('error', (error) => resolve({ status: null, signal: null, output: [...output, `${error.message}\n`] }));
    child.on('close', (status, signal) => resolve({ status, signal, output }));
  });
}

// Runs the commands of one step in order and keeps its output; stops at
// the first failure.
async function runStep(step, { cwd, run }) {
  const output = [];
  const started = Date.now();
  for (const command of step.commands()) {
    const result = await run(command, cwd);
    output.push(...result.output);
    if (result.status !== 0) {
      return { ok: false, status: result.status, signal: result.signal, seconds: (Date.now() - started) / 1000, output };
    }
  }
  return { ok: true, seconds: (Date.now() - started) / 1000, output };
}

const outputLines = (output) => output.join('').split(/\r?\n/).map((line) => line.trimEnd()).filter((line) => line !== '');

// jest's own line when --findRelatedTests relates no suite (--passWithNoTests
// keeps the exit at 0): the step started, no suite ran.
const NO_JEST_TESTS = /^No tests found, exiting with code 0\s*$/m;

export async function main({
  cwd = REPO_ROOT,
  run = runCommand,
  git = execFileSync,
  exists = fs.existsSync,
  env = process.env,
  ceiling = issueCeiling,
  // null disables the host baseline (the tests pass it so a developer's own
  // baseline file cannot change what they assert).
  baseline = path.join(cwd, ...BASELINE_FILE.split('/')),
  log = console.log,
  logError = console.error,
} = {}) {
  const startedAt = Date.now();
  const fail = (message, code) => {
    logError(`check:fast: FAIL — ${message}`);
    return code;
  };

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
  } catch (error) {
    return fail(`cannot read package.json: ${error.message}`, 2);
  }
  const arch = parseArchScript(pkg.scripts?.['arch:check']);
  if (arch === null) return fail('package.json has no parsable arch:check script (--config <file> --baseline <file> <zones…>)', 2);
  const diagnostics = [];
  const flags = nodeTestFlags(pkg.scripts?.test, diagnostics);
  if (diagnostics.length > 0) return fail(`cannot read the node --test flags from npm test: ${diagnostics.join('; ')}`, 2);

  const baseRef = env.CHECK_FAST_BASE || 'origin/main';
  const changes = changedFiles({ git, cwd, exists, baseRef });
  if (changes.error) return fail(changes.error, 2);
  if (changes.files.length === 0) {
    log(`check:fast: OK — no changed files relative to ${baseRef} (base ${changes.base.slice(0, 7)})`);
    return 0;
  }
  log(`check:fast: base ${changes.base.slice(0, 7)} — ${changes.files.length} changed file(s) relative to ${baseRef}`);
  for (const file of changes.files) log(`  ${file.deleted ? 'D' : 'M'} ${file.path}`);

  let sources;
  try {
    sources = gitPaths(git, cwd, ['ls-files', '--cached', '--others', '--exclude-standard']).filter((file) => CODE_FILE.test(file));
  } catch (error) {
    return fail(`git failed while listing the sources: ${reason(error)}`, 2);
  }
  const graph = buildImportGraph(sources, (file) => readSourceFile(path.join(cwd, file)));
  const plan = planChecks({
    files: changes.files,
    arch,
    sources,
    importers: graph.importers,
    text: graph.text,
    jestMode: env.CHECK_FAST_JEST === 'related' ? 'related' : 'direct',
  });
  const known = partitionBaseline(plan.node.tests ?? [], baseline === null ? [] : readBaseline(baseline));
  if (known.known.length > 0) {
    plan.node = known.tests.length > 0 ? { tests: known.tests } : {
      skip: 'every selected suite is on the host baseline',
    };
  }

  let jestCli = null;
  if (plan.jest.skip === undefined) {
    try {
      jestCli = createRequire(path.join(cwd, 'package.json')).resolve('jest/bin/jest');
    } catch {
      return fail('jest is not installed — run `npm ci`', 2);
    }
  }

  // Asks GitHub only when the guard is about to run.
  let nodeEnv;
  if (plan.node.tests?.includes(CITATION_GUARD)) {
    const { value, notes } = ceiling({ given: env.KUDY_MAX_ISSUE_NUMBER, consumer: 'the citation guard' });
    for (const note of notes) log(`NOTE [node] ${note}`);
    if (value !== undefined) nodeEnv = { ...env, KUDY_MAX_ISSUE_NUMBER: value };
  }

  const steps = new Map(buildSteps(plan, { env, flags, jestCli, nodeEnv }).map((step) => [step.id, step]));
  const failed = [];
  let skipped = 0;
  for (const wave of WAVES) {
    const running = [];
    for (const id of wave) {
      const step = steps.get(id);
      if (step.skip !== undefined) {
        log(`SKIP [${id}] ${step.skip}`);
        skipped++;
        continue;
      }
      running.push(step);
    }
    for (const step of running) {
      for (const command of step.commands()) {
        log(`RUN  [${step.id}] ${command.label}`);
        // What a runner executes is a judgement call — show what was chosen.
        for (const file of command.listed ?? []) log(`      ${file}`);
      }
    }
    if (wave.includes('node')) {
      for (const file of known.known) log(`SKIP [node] ${file} — on the host baseline (${BASELINE_FILE}); remove the line once it passes here`);
    }
    const outcomes = await Promise.all(running.map((step) => runStep(step, { cwd, run })));
    for (const [index, step] of running.entries()) {
      const outcome = outcomes[index];
      if (!outcome.ok) {
        const how = outcome.signal ? `signal ${outcome.signal}` : `exit ${outcome.status ?? 'could not start'}`;
        logError(`FAIL [${step.id}] ${how} — ${outcome.seconds.toFixed(1)} s`);
        for (const line of outputLines(outcome.output)) log(line);
        // The host baseline is the loop's one escape hatch: name it where a
        // developer meets a suite that fails whatever the change is.
        if (step.id === 'node') logError(`      a suite that fails on this host for reasons no change can fix belongs in ${BASELINE_FILE} — check:fast then skips it by name`);
        failed.push(step.id);
        continue;
      }
      // jest started in related mode and related no suite: nothing ran, so the
      // step is a skip with its reason, not a green step.
      if (step.id === 'jest' && plan.jest.related && NO_JEST_TESTS.test(outcome.output.join(''))) {
        log('SKIP [jest] jest relates no suite to a changed file (--findRelatedTests)');
        skipped++;
        continue;
      }
      log(`ok   [${step.id}] ${outcome.seconds.toFixed(1)} s`);
      const lines = outputLines(outcome.output);
      if (lines.length > PASS_TAIL_LINES) log(`      … last ${PASS_TAIL_LINES} of ${lines.length} output lines`);
      for (const line of lines.slice(-PASS_TAIL_LINES)) log(`      ${line}`);
    }
  }

  const total = ((Date.now() - startedAt) / 1000).toFixed(1);
  const ran = steps.size - skipped;
  if (failed.length > 0) {
    logError(`check:fast: FAIL — ${failed.join(', ')} (${failed.length} of ${ran} step(s)) in ${total} s`);
    return 1;
  }
  log(`check:fast: OK — ${ran} step(s) green, ${skipped} skipped, ${total} s — a loop, not the gate: run the full checks before a PR`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  process.exitCode = await main();
}
