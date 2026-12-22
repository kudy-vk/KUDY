// G23.03 (issue #661) — the committed wiring of the Android E2E suite is
// configuration-as-code (implementation-rules 1/7): removing the npm-test
// glob, the `e2e:android` script or the artifacts gitignore turns this test
// red, so the suite cannot silently leave the default test command or start
// polluting git status again.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { repoRoot } from '../validate/tools-check.mjs';
import { createE2EOriginServer } from '../e2e-origin/serve-e2e-origin.mjs';
import { waitForServerFeedback } from './discovery.mjs';
import { assertKudySettings, assertWaitingKudyPiece, coldStart } from './run-e2e.mjs';
import { parseDump } from './driver.mjs';

const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));

test('the npm-test glob includes the e2e-android suite', () => {
  const globs = packageJson.scripts.test.split(/\s+/);
  assert.ok(
    globs.includes('"tools/e2e-android/*.test.mjs"'),
    'npm test no longer runs tools/e2e-android/*.test.mjs — restore the glob',
  );
});

test('the e2e:android script points at the runner', () => {
  assert.equal(packageJson.scripts['e2e:android'], 'node tools/e2e-android/run-e2e.mjs');
});

// The 2026-11-28 owner decision (#519): the piece is named «Налады» and opens
// the KUDY screen. Both Android XML dumps expose enabled=true, unlike the
// pre-#216 smoke test.
test('the Android smoke assertion agrees with the native settings piece', () => {
  const node = (enabled, description = 'Налады') =>
    parseDump('<node resource-id="city-menu-access-kudy" clickable="true" enabled="' +
      enabled + '" content-desc="' + description + '" bounds="[0,0][100,100]"/>');
  assert.doesNotThrow(() => assertWaitingKudyPiece(node('true')));
  assert.throws(() => assertWaitingKudyPiece(node('false')), /enabled for movement/);
  assert.throws(() => assertWaitingKudyPiece(node('true', '')), /enabled for movement/);
  assert.throws(() => assertWaitingKudyPiece([]), /enabled for movement/);
  const source = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs'), 'utf8');
  assert.match(source, /assertWaitingKudyPiece\(nodes\)/);
  assert.match(source, /driver\.tapSelector\(\{ testID: 'city-menu-access-kudy' \}/);
  assert.match(source, /dump-map-menu-after-kudy\.xml/);
  assert.doesNotMatch(source, /kudy\.enabled\) throw new DriverError/);
});

test('map-menu smoke finds the KUDY guide-hints switch below the visible settings list', async () => {
  for (const [width, height, initiallyVisible] of [[1080, 2400, false], [720, 1280, true]]) {
    let visible = initiallyVisible;
    const swipes = [];
    const node = (id, bounds) => '<node resource-id="' + id + '" bounds="' + bounds + '"/>';
    const bounds = (x1, y1, x2, y2) => '[' + x1 + ',' + y1 + '][' + x2 + ',' + y2 + ']';
    const driver = {
      dump: async () => ({ xml:
        node('screen-KUDY', bounds(0, 0, width, height)) +
        node('scroll-my', bounds(0, 200, width, height - 100)) +
        node('my-guides-section', bounds(0, 400, width, height - 100)) +
        (visible ? node('btn-guide-hints', bounds(0, height - 300, 100, height - 200)) : ''),
      }),
      exec: async (args) => { swipes.push(args); visible = true; },
    };
    await assertKudySettings(driver);
    const top = 200;
    const viewportHeight = height - 100 - top;
    assert.deepEqual(swipes, initiallyVisible ? [] : [[
      'shell', 'input', 'swipe', String(width / 2), String(top + viewportHeight * 0.8),
      String(width / 2), String(top + viewportHeight * 0.2), '350',
    ]]);
  }
  const source = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs'), 'utf8');
  assert.match(source, /await driver\.waitFor\(\{ testID: 'screen-KUDY' \},[^\n]*\n\s*await assertKudySettings\(driver\)/);
});

test('map-menu smoke finds a missing guides section even when hints are visible', async () => {
  const driver = {
    dump: async () => ({ xml:
      '<node resource-id="screen-KUDY" bounds="[0,0][720,1280]"/>' +
      '<node resource-id="scroll-my" bounds="[0,200][720,1180]"/>' +
      '<node resource-id="btn-guide-hints" bounds="[0,980][100,1080]"/>',
    }),
    exec: async () => {},
  };
  await assert.rejects(assertKudySettings(driver), /testID my-guides-section not visible in scroll-my/);
});

test('the Metro spawn pins every runner-controlled EXPO_PUBLIC_ key against a host .env', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(
    source,
    /EXPO_PUBLIC_CATALOG_ORIGIN: '',\n\s*EXPO_PUBLIC_DEMO_MODE: '',\n\s*EXPO_PUBLIC_E2E_FEEDBACK: '',\n\s*EXPO_PUBLIC_FEEDBACK_FUNCTIONS_URL: '',\n\s*\.\.\.env,/,
    'startMetro must default-pin every runner-controlled EXPO_PUBLIC_ key (catalog origin, demo mode, E2E feedback, feedback base URL) to the empty string before the caller env: Expo CLI loads the project .env for every EXPO_PUBLIC_ key missing from process.env, so without a pin a host .env leaks into the served bundle — the catalog pin alone guarded the phase A no-origin contract (issue #135), the other three keys would inject demo content or feedback wiring into the suites (issue #162)',
  );
});

test('the walk command reaches device checks instead of rejecting the suite', () => {
  const runner = path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs');
  const source = fs.readFileSync(runner, 'utf8');
  assert.match(source, /await runWalkSuite\(\{ driver, url: devClientUrl\(metroPort\), runCase, coldStart, originLogPath \}\)/,
    'the walk CLI must execute the walk suite after device checks');
  const result = spawnSync(process.execPath, [runner, '--suite', 'walk', '--serial', 'emulator-missing'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /SKIP e2e:android walk/);
  assert.doesNotMatch(result.stdout, /PASS /);
});

test('the recovery command is wired and skips visibly without a device', () => {
  const runner = path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs');
  const source = fs.readFileSync(runner, 'utf8');
  assert.match(source, /await runRecoverySuite\(\{/,
    'the recovery CLI must execute the recovery suite after device checks');
  const result = spawnSync(process.execPath, [runner, '--suite', 'recovery', '--serial', 'emulator-missing'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /SKIP e2e:android recovery/);
  assert.doesNotMatch(result.stdout, /PASS /);
});

test('the discovery command reaches device checks instead of rejecting the suite', () => {
  const source = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs'), 'utf8');
  assert.match(source, /await runDiscoverySuite\(\{[\s\S]*?driver, url: devClientUrl\(metroPort\), runCase, coldStart,/);
  assert.match(source, /feedbackBaseUrl: `http:\/\/127\.0\.0\.1:\$\{originPort\}\/functions\/v1\/feedback`/);
  const discovery = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/discovery.mjs'), 'utf8');
  assert.match(discovery, /waitForServerFeedback\(feedbackBaseUrl, \{ revision: 2, score: 5, deleted: false \}\)/,
    'the edit must prove a new server revision and score');
  const result = spawnSync(process.execPath, ['tools/e2e-android/run-e2e.mjs', '--suite', 'discovery', '--serial', 'missing-emulator'], {
    cwd: repoRoot, encoding: 'utf8', timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /SKIP e2e:android discovery/);
});

test('the Android feedback assertion reads the changed server revision', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kudy-android-feedback-'));
  const server = createE2EOriginServer({ root });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/functions/v1/feedback`;
  const target = { kind: 'guide', route_id: 'e2e-free-guide', version: '1', locale: 'be' };
  const put = (revision, score) => fetch(base, {
    method: 'PUT',
    headers: { authorization: 'Bearer kudy-synthetic-feedback-secret', 'content-type': 'application/json' },
    body: JSON.stringify({ mutation_id: `00000000-0000-4000-8000-${String(revision).padStart(12, '0')}`,
      target, expected_revision: revision - 1, score, reason_codes: [], disclosure_version: 'feedback-disclosure-1' }),
  });
  try {
    assert.equal((await put(1, 4)).status, 200);
    await assert.rejects(waitForServerFeedback(base, { revision: 2, score: 5, deleted: false }, 1),
      /did not reach revision 2/);
    assert.equal((await put(2, 5)).status, 200);
    await waitForServerFeedback(base, { revision: 2, score: 5, deleted: false });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the Android feedback read times out when the server stalls mid-response', async () => {
  const server = createServer((request, response) => {
    request.resume();
    request.on('end', () => {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.write('{"revision":');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/functions/v1/feedback`;
  try {
    const started = Date.now();
    await assert.rejects(
      waitForServerFeedback(base, { revision: 2, score: 5, deleted: false }, 80),
      /did not reach revision 2/,
    );
    assert.ok(Date.now() - started < 1_000, 'the stalled read must respect the suite deadline');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('cold start verifies the menu before warming the legacy Explore suites', async () => {
  let dumps = 0;
  const calls = [];
  const driver = {
    forceStop: async () => { calls.push('stop'); },
    launchDeepLink: async (url) => { calls.push(url); },
    dump: async () => {
      dumps += 1;
      if (dumps === 1) throw new Error('adb timed out during uiautomator dump');
      const id=dumps===2?'screen-Menu':'screen-Explore';
      return { localPath: '/tmp/fresh-dump.xml', xml: `<node resource-id="${id}" bounds="[0,0][10,10]"/>` };
    },
  };
  await coldStart(driver, 'kudy://expo-development-client/', { timeoutMs: 2_000, caseSlug: 'retry' });
  assert.deepEqual(calls, ['stop', 'kudy://expo-development-client/', 'kudy://explore']);
  assert.equal(dumps, 3);
});

test('home-only cold start stays on the new menu', async () => {
  const launches=[];
  const driver={forceStop:async()=>{},launchDeepLink:async url=>{launches.push(url);},dump:async()=>({localPath:'menu.xml',xml:'<node resource-id="screen-Menu"/>'})};
  await coldStart(driver,'kudy://expo-development-client/',{timeoutMs:100,caseSlug:'home',homeOnly:true});
  assert.deepEqual(launches,['kudy://expo-development-client/']);
});

test('the old home marker alone cannot satisfy the new cold-start contract', async () => {
  const driver={forceStop:async()=>{},launchDeepLink:async()=>{},dump:async()=>({localPath:'old.xml',xml:'<node resource-id="screen-Explore"/>'})};
  await assert.rejects(coldStart(driver,'kudy://expo-development-client/',{timeoutMs:20,caseSlug:'old'}),/waiting for screen-Menu/);
});

test('cold start reports a persistent dump failure at its deadline', async () => {
  const driver = {
    forceStop: async () => {},
    launchDeepLink: async () => {},
    dump: async () => { throw new Error('adb still unavailable'); },
  };
  await assert.rejects(
    coldStart(driver, 'kudy://expo-development-client/', { timeoutMs: 20, caseSlug: 'failure' }),
    /timeout after 20 ms waiting for screen-Menu.*adb still unavailable/,
  );
});

test('the Android origin stays on loopback and is reached through adb reverse', () => {
  const runner = fs.readFileSync(path.join(repoRoot, 'tools/e2e-android/run-e2e.mjs'), 'utf8');
  const origin = fs.readFileSync(path.join(repoRoot, 'tools/e2e-origin/serve-e2e-origin.mjs'), 'utf8');
  assert.match(origin, /server\.listen\(args\.port, '127\.0\.0\.1', resolve\)/);
  assert.match(runner, /await driver\.exec\(\['reverse', `tcp:\$\{originPort\}`, `tcp:\$\{originPort\}`\]\)/);
  assert.match(runner, /EXPO_PUBLIC_CATALOG_ORIGIN: `http:\/\/localhost:\$\{originPort\}`/);
});

test('the driver artifacts folder is git-ignored', () => {
  const artifacts = path.join(repoRoot, 'tools', 'e2e-android', 'artifacts');
  fs.mkdirSync(artifacts, { recursive: true });
  const probe = path.join(artifacts, 'gitignore-probe.tmp');
  fs.writeFileSync(probe, 'probe\n');
  try {
    const check = execFileSync('git', ['check-ignore', '-v', probe], { cwd: repoRoot, encoding: 'utf8' });
    assert.match(check, /tools\/e2e-android\/artifacts/);
  } finally {
    fs.rmSync(probe, { force: true });
  }
});

test('the recorded dump fixtures are committed next to the tests', () => {
  const fixtures = path.join(repoRoot, 'tools', 'e2e-android', 'fixtures');
  const names = fs.readdirSync(fixtures).filter((name) => name.endsWith('.xml'));
  assert.ok(names.length >= 2, `expected recorded dump fixtures, found: [${names.join(', ')}]`);
});
