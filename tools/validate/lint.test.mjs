// The ESLint gate over the product zones — eslint.config.mjs, the `lint` and
// `lint:baseline` scripts, the baseline eslint-suppressions.json and the CI
// step that runs them — stays wired (implementation-rules 1 and 7). The
// production pass is the required `lint` job itself and `npm run ci:local`;
// it is not repeated here. The probes under fixtures/product/ go through the
// same config and ESLint engine (ignore: false — a normal run ignores them).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { eslintBin, repoRoot } from './tools-check.mjs';

const PROBE_DIR = 'tools/validate/fixtures/product';
const BASELINE_FILE = 'eslint-suppressions.json';
const PRODUCT_ZONES = ['app', 'components', 'controllers', 'contracts', 'core', 'services', 'web'];

// The rule groups of the product pass.
const TYPED_RULES = [
  '@typescript-eslint/no-floating-promises',
  '@typescript-eslint/no-explicit-any',
  'react-hooks/rules-of-hooks',
  'react-hooks/exhaustive-deps',
  'no-empty',
];
const FETCH_RULES = ['no-restricted-globals', 'no-restricted-properties'];
const COLOUR_RULE = 'no-restricted-syntax';

// The committed baseline per rule. Fixing violations lowers it: `npm run
// lint:baseline` prunes the file, then lower the numbers here in the same
// change. Raising them puts new violations into the baseline — a review
// finding, never a fix.
const BASELINE_BY_RULE = {
  '@typescript-eslint/no-floating-promises': 5,
  'no-restricted-syntax': 53,
  'react-hooks/exhaustive-deps': 6,
};

// Each probe isolates exactly one violation and says which rule reports it;
// clean.tsx satisfies every rule (implementation-rules 14).
const PROBES = {
  'clean.tsx': [],
  'conditional-hook.tsx': ['react-hooks/rules-of-hooks'],
  'empty-catch.ts': ['no-empty'],
  'explicit-any.ts': ['@typescript-eslint/no-explicit-any'],
  'fetch-in-component.tsx': ['no-restricted-globals'],
  'floating-promise.ts': ['@typescript-eslint/no-floating-promises'],
  'globalthis-fetch.ts': ['no-restricted-properties'],
  'hex-literal.ts': ['no-restricted-syntax'],
  'hex-template.ts': ['no-restricted-syntax'],
  'missing-dependency.tsx': ['react-hooks/exhaustive-deps'],
};

// One ESLint instance answers the config lookups and lints the probes: the
// same engine the CLI drives, without a process and a config load per file.
const eslint = new ESLint({ cwd: repoRoot, ignore: false });

async function severities(relativeFile) {
  const { rules } = await eslint.calculateConfigForFile(path.join(repoRoot, relativeFile));
  return Object.fromEntries(Object.entries(rules).map(([id, option]) => [id, Array.isArray(option) ? option[0] : option]));
}

// The first TypeScript source of a zone in path order. Tests and declarations
// carry other conventions.
function firstSource(zone) {
  const walk = (relative) => {
    const entries = fs.readdirSync(path.join(repoRoot, relative), { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || ['fixtures', '__tests__', 'node_modules', 'test-browser', 'e2e'].includes(entry.name) || child === 'web/content') continue;
        const found = walk(child);
        if (found) return found;
      } else if (/\.(ts|tsx|mts)$/.test(entry.name) && !/\.(test|spec)\.[cm]?tsx?$/.test(entry.name) && !/\.d\.[cm]?ts$/.test(entry.name)) {
        return child;
      }
    }
    return null;
  };
  const found = walk(zone);
  assert.ok(found, `${zone} has no TypeScript source to sample`);
  return found;
}

test('guard: npm scripts lint and lint:baseline run eslint over the zones', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.lint, 'node tools/validate/lint-baseline-check.mjs && eslint --no-warn-ignored --max-warnings=0 app components controllers contracts core services web tools');
  assert.equal(
    pkg.scripts['lint:baseline'],
    'eslint --no-warn-ignored --max-warnings=0 app components controllers contracts core services web --prune-suppressions'
  );
});

test('guard: Next builds delegate lint to the required root pass with the shared baseline', async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'web/package.json'), 'utf8'));
  // Next's internal ESLint API does not apply the root CLI's bulk suppressions.
  // Keep the build's typecheck and rendered-output scan; root lint is mandatory.
  assert.match(pkg.scripts.build, /^next build --no-lint && /);
  const rules = await severities('web/components/city-map.tsx');
  for (const rule of [...TYPED_RULES, ...FETCH_RULES, COLOUR_RULE]) assert.equal(rules[rule], 2);
});

test('guard: every product zone gets the typed rules; the two exceptions hold', async () => {
  for (const zone of PRODUCT_ZONES) {
    const sample = firstSource(zone);
    const rules = await severities(sample);
    for (const rule of [...TYPED_RULES, COLOUR_RULE]) assert.equal(rules[rule], 2, `${sample}: ${rule} must be an error`);
    for (const rule of FETCH_RULES) assert.equal(rules[rule], zone === 'services' ? 0 : 2, `${sample}: ${rule} has the wrong severity`);
    const config = await eslint.calculateConfigForFile(path.join(repoRoot, sample));
    assert.equal(config.linterOptions.noInlineConfig, true, `${sample}: inline rule overrides must be disabled`);
  }
  // The network is reached from services/ only; everywhere else fetch is a finding.
  const component = await severities(firstSource('components'));
  for (const rule of [...FETCH_RULES, COLOUR_RULE]) assert.equal(component[rule], 2, `components/: ${rule} must be an error`);
  const service = await severities(firstSource('services'));
  for (const rule of FETCH_RULES) assert.notEqual(service[rule], 2, `services/: ${rule} must not apply — the network is reached from here`);
  assert.equal(service[COLOUR_RULE], 2, 'services/: a colour literal is still a finding');
  // Colours are tokens: components/design-tokens.ts is where the literals live.
  assert.notEqual((await severities('components/design-tokens.ts'))[COLOUR_RULE], 2);
});

test('guard: each probe reports exactly its rule', async () => {
  assert.deepEqual(
    fs.readdirSync(path.join(repoRoot, PROBE_DIR)).sort(),
    Object.keys(PROBES).sort(),
    'every probe is named here'
  );
  const results = await eslint.lintFiles([path.join(repoRoot, PROBE_DIR)]);
  assert.equal(results.length, Object.keys(PROBES).length, 'every probe is linted');
  for (const result of results) {
    const name = path.basename(result.filePath);
    assert.deepEqual(
      result.messages.map((message) => message.ruleId).sort(),
      [...PROBES[name]].sort(),
      `${name} must report exactly ${JSON.stringify(PROBES[name])}`
    );
  }
});

test('guard: the baseline holds the committed violations per rule', () => {
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, BASELINE_FILE), 'utf8'));
  const totals = {};
  for (const [file, rules] of Object.entries(baseline)) {
    assert.ok(fs.existsSync(path.join(repoRoot, file)), `${BASELINE_FILE}: ${file} is gone — run npm run lint:baseline`);
    for (const [rule, { count }] of Object.entries(rules)) {
      assert.ok([...TYPED_RULES, ...FETCH_RULES, COLOUR_RULE].includes(rule), `${BASELINE_FILE}: ${rule} is not a rule of the product pass`);
      totals[rule] = (totals[rule] ?? 0) + count;
    }
  }
  assert.deepEqual(
    totals,
    BASELINE_BY_RULE,
    'the baseline differs from the pins: lower the pins in this file after `npm run lint:baseline`; raising them is a review finding'
  );
});

test('guard: ESLint fails on a violation the baseline lacks and on an entry that no longer occurs', () => {
  // ESLint's own ratchet, pinned through its CLI with a throwaway config
  // outside the checkout: it is what makes eslint-suppressions.json a ceiling
  // and not an allowance.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kudy-lint-baseline-'));
  try {
    fs.writeFileSync(
      path.join(dir, 'eslint.config.mjs'),
      "export default [{ files: ['**/*.ts'], rules: { 'no-restricted-globals': ['error', 'fetch'] } }];\n"
    );
    const probe = path.join(dir, 'probe.ts');
    const location = path.join(dir, 'suppressions.json');
    const lint = (args) => spawnSync(
      process.execPath,
      [eslintBin, '--config', path.join(dir, 'eslint.config.mjs'), '--suppressions-location', location, ...args],
      { cwd: dir, encoding: 'utf8' }
    );

    fs.writeFileSync(probe, "export const x = fetch('/a');\n");
    assert.equal(lint(['--suppress-all', probe]).status, 0);
    assert.equal(lint([probe]).status, 0, 'a violation the baseline holds passes');

    fs.writeFileSync(probe, "export const x = fetch('/a'); fetch('/b');\n");
    const added = lint([probe]);
    assert.equal(added.status, 1, 'another violation of the same rule in the same file must fail');
    assert.match(added.stdout, /no-restricted-globals/);

    fs.writeFileSync(probe, 'export const x = 1;\n');
    const stale = lint([probe]);
    assert.notEqual(stale.status, 0, 'an entry that no longer occurs must fail — the baseline only shrinks');
    assert.match(`${stale.stdout}${stale.stderr}`, /suppressions left that do not occur anymore/);
    assert.equal(lint(['--prune-suppressions', probe]).status, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(location, 'utf8')), {}, 'pruning removes the entry that no longer occurs');

    const other = path.join(dir, 'other.ts');
    fs.writeFileSync(other, "export const y = fetch('/b');\n");
    const fresh = lint([other]);
    assert.equal(fresh.status, 1, 'a violation the baseline does not hold fails');
    assert.match(fresh.stdout, /no-restricted-globals/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('guard: the required lint job runs npm run lint', () => {
  const workflow = fs.readFileSync(path.join(repoRoot, '.github', 'workflows', 'required-checks.yml'), 'utf8').replace(/\r\n/g, '\n');
  const start = workflow.indexOf('\n  lint:');
  const end = workflow.indexOf('\n  server-typecheck:');
  assert.ok(start !== -1 && end > start, 'required-checks.yml has no lint job to check');
  const job = workflow.slice(start, end);
  assert.match(job, /run:\s*npm run lint\s*$/m);
  assert.match(job, /fetch-depth:\s*0\b/);
  assert.ok(job.includes('LINT_BASE_SHA: ${{ github.event.pull_request.base.sha || github.event.before }}'));
});


test('guard: an inline eslint-disable cannot hide a new violation', async () => {
  const filePath = path.join(repoRoot, PROBE_DIR, 'explicit-any.ts');
  const source = fs.readFileSync(filePath, 'utf8').replace(/^(export )/m, '// eslint-disable-next-line @typescript-eslint/no-explicit-any\n$1');
  assert.match(source, /eslint-disable-next-line/);
  const [result] = await eslint.lintText(source, { filePath });
  assert.ok(result.messages.some(message => message.ruleId === '@typescript-eslint/no-explicit-any'));
  assert.ok(result.warningCount > 0, 'inline override must be reported');
});

test('guard: the production baseline check rejects growth against the exact base', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kudy-lint-ratchet-'));
  try {
    const git = (...args) => {
      const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };
    const baseline = path.join(dir, BASELINE_FILE);
    const write = data => fs.writeFileSync(baseline, JSON.stringify(data));
    const commit = () => {
      git('add', BASELINE_FILE);
      git('-c', 'user.name=Lint fixture', '-c', 'user.email=fixture@example.invalid', '-c', `core.hooksPath=${dir}/no-hooks`, 'commit', '-qm', 'fixture');
      return git('rev-parse', 'HEAD');
    };
    const run = sha => spawnSync(process.execPath, [path.join(repoRoot, 'tools/validate/lint-baseline-check.mjs')], {
      cwd: dir, encoding: 'utf8', env: { ...process.env, LINT_BASE_SHA: sha },
    });
    git('init', '-q');
    const rule = 'no-restricted-globals';
    write({ 'a.ts': { [rule]: { count: 2 } } });
    const sha = commit();
    assert.equal(run(sha).status, 0, 'the original debt passes');
    write({ 'a.ts': { [rule]: { count: 1 } } });
    assert.equal(run(sha).status, 0, 'debt can shrink');
    write({ 'a.ts': { [rule]: { count: 3 } } });
    const grown = run(sha);
    assert.equal(grown.status, 1);
    assert.match(grown.stderr, /baseline grew from 2 to 3/);
    write({ 'b.ts': { [rule]: { count: 1 } } });
    const moved = run(sha);
    assert.equal(moved.status, 1, 'a new file/rule pair fails even if the global count decreases');
    assert.match(moved.stderr, /baseline grew from 0 to 1/);
    assert.equal(run('0'.repeat(40)).status, 1, 'an unavailable base fails closed');

    const invalid = (label, diagnostic) => {
      const result = run(sha);
      assert.equal(result.status, 1, `${label}: ${result.stderr}`);
      assert.match(result.stderr, diagnostic, label);
    };
    fs.writeFileSync(baseline, '{');
    invalid('malformed JSON', /lint baseline:.*(?:JSON|Unexpected end)/i);
    for (const data of [null, [], 'invalid']) {
      write(data);
      invalid('invalid baseline shape', /invalid ESLint baseline/);
    }
    for (const rules of [null, [], 'invalid']) {
      write({ 'a.ts': rules });
      invalid('invalid rule map', /invalid rules: a\.ts/);
    }
    for (const value of [null, {}, { count: -1 }, { count: 0 }, { count: 1.5 }, { count: '1' }, { count: Number.MAX_SAFE_INTEGER + 1 }]) {
      write({ 'a.ts': { [rule]: value } });
      invalid('invalid count', /invalid count: a\.ts \(no-restricted-globals\)/);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
