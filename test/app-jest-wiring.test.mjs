import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const jestConfig = readFileSync(join(root, 'jest.config.js'), 'utf8');

test('guard: the app/ component suite is wired into npm test (implementation-rules 7)', () => {
  assert.match(
    pkg.scripts.test,
    /&& jest --config jest\.config\.js$/,
    'npm test must run jest (jest-expo, app/**/*.test.tsx) after the node --test suites'
  );
  assert.match(jestConfig, /preset:\s*["']jest-expo["']/, 'jest config must use the jest-expo preset');
  assert.match(
    jestConfig,
    /app\/\*\*\/\*\.test\.tsx/,
    'jest config must match app/**/*.test.tsx'
  );
  assert.match(
    jestConfig,
    /components\/\*\*\/\*\.test\.tsx/,
    'jest config must match components/**/*.test.tsx (the guide-card suite lives in the components zone — reverting the glob would silently drop it from npm test)'
  );
});

test('guard: map-menu behavioral suites remain in the root runners', () => {
  const folder = 'docs/design/brand/outputs/menu-map-city-only';
  for (const suite of ['magnet.test.mjs', 'amber-light.test.mjs']) {
    assert.ok(pkg.scripts.test.includes(`${folder}/${suite}`), `npm test must run ${suite}`);
  }
  assert.ok(
    pkg.scripts.test.includes('components/menu-map-city-only/native/model.test.mjs') && jestConfig.includes('components/**/*.test.tsx'),
    'Jest must discover the map-menu responder and accessibility suite',
  );
});

// #132: jest's 5000 ms default per-test timeout fails the heavy render suites
// under full-run CPU contention on the dev host (hint-card, discovery, place
// timed out in the first ci:local run; the same tests take 8.6 s idle). The
// node --test half of npm test pins 60000 ms for the same reason; dropping
// this pin must turn this guard red (implementation-rules 1).
test('guard: jest runs on the 60 s per-test timeout contract, not the 5 s default', () => {
  assert.match(
    jestConfig,
    /testTimeout:\s*60000/,
    'jest config must pin testTimeout: 60000 — the 5 s default fails heavy render suites under full-run CPU contention'
  );
});

// G06.10.f (issue #406): the reanimated base must stay jest-mocked through
// the official mock plus the controllable useReducedMotion stub — dropping
// the mapping loads the real base and its worklet runtime, which jest
// cannot run (implementation-rules 1: the wiring itself is guarded).
test('guard: the reanimated base is mocked with the reduce-motion seam (G06.10.f)', () => {
  assert.match(
    jestConfig,
    /"\^react-native-reanimated\$"/,
    'jest config must map react-native-reanimated to the official-mock stand-in'
  );
  assert.match(
    jestConfig,
    /"\^react-native-reanimated\/mock\$"/,
    'the mock subpath must map to its own delegator — expo-router\'s testing-library factory returns require("react-native-reanimated/mock") and would hand the app suites the stub-less official mock'
  );
  const standIn = readFileSync(join(root, 'test', 'reanimated-stand-in.js'), 'utf8');
  assert.match(
    standIn,
    /react-native-reanimated/,
    'the stand-in must build on the official mock, not reimplement the base'
  );
  assert.match(
    standIn,
    /useReducedMotion/,
    'the official mock omits useReducedMotion — the motion tests need the controllable stub'
  );
});

// issue #581: expo-router's testing-library factory returns `{}` for every
// error of require("react-native-reanimated/mock") — one cold full run died
// with `Easing` undefined and nothing said why. The delegator logs the error
// before it rethrows it; dropping that line must turn this guard red
// (implementation-rules 1: the wiring itself is guarded).
test('guard: a failed stand-in load names its cause before the factory swallows it (#581)', () => {
  const delegator = readFileSync(join(root, 'test', 'reanimated-mock-subpath.js'), 'utf8');
  const cause = new Error('jest: failed to cache transform results');
  const logged = [];
  const module = { exports: {} };
  const load = () => runInNewContext(delegator, {
    require: (id) => {
      assert.equal(id, './reanimated-stand-in.js', 'the delegator loads the stand-in and nothing else');
      throw cause;
    },
    module,
    exports: module.exports,
    console: { error: (...args) => logged.push(args) },
  });
  assert.throws(load, (error) => error === cause, 'the delegator must rethrow the original error');
  assert.equal(logged.length, 1, 'the delegator must log the failure once');
  assert.match(String(logged[0][0]), /reanimated stand-in/, 'the log line must name the stand-in');
  assert.equal(logged[0][1], cause, 'the log line must carry the original error');
});

// #337: decode-uri-component 0.5.1 (the security-fix override) ships ESM-only;
// jest-expo's preset ignore list does not transform it and the app suites that
// reach query-string die on the ESM parse error. Dropping the entry from the
// config's transformIgnorePatterns must turn this guard red
// (implementation-rules 1: the wiring itself is guarded).
test('guard: decode-uri-component stays inside the jest transform allowlist (#337)', () => {
  assert.match(
    jestConfig,
    /transformIgnorePatterns:/,
    'jest config must pin transformIgnorePatterns explicitly'
  );
  assert.match(
    jestConfig,
    /native-base\|decode-uri-component(?:\|standard-navigation)?\)\)/,
    'transformIgnorePatterns must keep decode-uri-component in the babel transform allowlist — the ESM-only advisory fix otherwise fails 25 suites at load'
  );
  // #339: standard-navigation (an expo-router 58 dependency) is ESM-only the
  // same way and joined the same negation group — the whole SDK 58 suite set
  // fails at load without it.
  assert.match(
    jestConfig,
    /decode-uri-component\|standard-navigation\)\)/,
    'transformIgnorePatterns must keep standard-navigation in the babel transform allowlist — the expo-router 58 ESM dependency otherwise fails the render suites at load'
  );
});
