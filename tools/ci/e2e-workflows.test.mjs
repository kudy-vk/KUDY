import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { tempScopeRepo, runScopeScript } from './temp-scope-repo.mjs';
import { androidE2eNeeded, changedFiles } from './android-e2e-scope.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (name) => {
  const source = fs.readFileSync(path.join(root, '.github', 'workflows', name), 'utf8');
  return { source, workflow: YAML.parse(source) };
};

test('web E2E runs on PRs with installed Chromium and the real build/test command', () => {
  const { source, workflow } = read('web-e2e.yml');
  assert.deepEqual(workflow.on.pull_request.branches, ['main']);
  const steps = workflow.jobs.journeys.steps;
  assert.ok(steps.some((step) => step.run === 'npm ci' && step['working-directory'] === 'web'));
  assert.ok(steps.some((step) => step.run === 'npx playwright install --with-deps chromium'));
  assert.ok(steps.some((step) => step.run?.includes('npm run e2e:web')));
  assert.match(source, /KUDY_CHROMIUM=.*playwright.*chromium\.executablePath/);
  assert.ok(!/continue-on-error:\s*true/.test(source));
});

test('Android E2E workflow runs smoke, walk and discovery when started manually', () => {
  const { source, workflow } = read('android-e2e.yml');
  assert.ok(!JSON.stringify(workflow.jobs['smoke-and-walk'].env).includes('${{ runner.'), 'runner context is unavailable in jobs.env');
  const steps = workflow.jobs['smoke-and-walk'].steps;
  assert.ok(steps.some((step) => step.run?.includes('ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"') && step.run.includes('>> "$GITHUB_ENV"')));
  assert.ok(steps.some((step) => step.run?.includes('expo prebuild') && step.run.includes('assembleDebug')));
  assert.ok(steps.some((step) => step.run?.includes('test -f "$ANDROID_AVD_HOME/kudy-ci.ini"')));
  assert.ok(steps.some((step) => step.run?.includes('npm run e2e:android -- --suite "$suite"')));
  assert.match(source, /--device pixel_5/);
  // The emulator image is the owner decision #164: android-36 ANR'd SystemUI
  // at any RAM and was never validated in the hosted job (PR #140, log #5).
  assert.match(source, /system-images;android-35;google_apis;x86_64/);
  assert.ok(!source.includes('system-images;android-36;google_apis;x86_64'),
    'the dropped android-36 image must not return into android-e2e.yml');
  assert.match(source, /for suite in smoke walk discovery; do/);
  assert.match(source, /SKIP e2e:android/);
  assert.ok(steps.some((step) => step.uses?.startsWith('actions/upload-artifact@') && step.if === 'failure()'));
  assert.match(source, /tools\/e2e-android\/artifacts\//);
});

// The owner disabled the manual hosted workflow (#627); keep its historical
// wiring guarded while the physical-device policy owns acceptance.
test('Android E2E has no automatic trigger; PR acceptance requires a physical device', () => {
  const { workflow } = read('android-e2e.yml');
  assert.deepEqual(Object.keys(workflow.on), ['workflow_dispatch'], 'no pull_request, push or schedule trigger');
  assert.deepEqual(Object.keys(workflow.jobs), ['smoke-and-walk']);
  assert.equal(workflow.jobs['smoke-and-walk'].needs, undefined, 'historical manual job wiring is unchanged');
  const rule = fs.readFileSync(path.join(root, 'docs', 'agent-rules', 'android-e2e-local.md'), 'utf8');
  assert.match(rule, /Do not dispatch or re-enable it/);
  assert.match(rule, /Neither hosted nor local emulator E2E is required for merge/);
  assert.match(rule, /Android acceptance uses a physical Android device/);
  assert.match(rule, /All other required CI checks, web E2E, branch protection, Voka and Judge remain mandatory/);
  assert.match(rule, /### Standard Android risk/);
  assert.match(rule, /adb -s <phone-serial> install -r <apk-path>/);
  assert.match(rule, /exact current PR HEAD/);
  assert.match(rule, /Record the build provenance: clean checkout, build configuration,\s*full commit SHA and SHA-256 APK/, 'record clean build provenance');
  assert.match(rule, /A build service's commit label alone does not establish that\s*uncommitted source or configuration changes were absent/, 'commit label alone is insufficient');
  assert.match(rule, /Verify that the installed APK matches\s+the recorded artifact/);
  assert.match(rule, /A signature mismatch is a blocker; do not uninstall or clear existing data without the owner's\s*explicit permission/, 'protect device data on signature mismatch');
  assert.match(rule, /full commit SHA, SHA-256 APK, device model,\s*Android version/);
  assert.match(rule, /Android version, build provenance, each scenario, expected and actual result, and links to\s*redacted logs\/screenshots or other direct evidence in the PR/, 'record scenario results and evidence');
  assert.match(rule, /Required Android acceptance that is FAIL or\s*NOT-VERIFIED blocks merge/);
  assert.match(rule, /A new HEAD requires fresh evidence for that HEAD/);
  assert.match(rule, /any required evidence is missing, record `Android device: NOT-VERIFIED \(<reason>\)`, not PASS/);
  assert.match(rule, /A failed scenario is FAIL, not NOT-VERIFIED/);
  assert.match(rule, /### High Android risk/);
  assert.match(rule, /require Android smoke before merge/);
  assert.match(rule, /npm run e2e:android -- --suite smoke --serial <phone-serial> --apk <apk-path>/);
  assert.doesNotMatch(rule, /--serial <emulator-serial>/);
  assert.match(rule, /### No Android impact/);
  assert.match(rule, /npm run e2e:android:local/, 'preserve the optional diagnostic runner');
  assert.match(rule, /when the owner explicitly requests\s*an emulator experiment/);
  assert.match(rule, /They are not Android acceptance and not a merge prerequisite/);
  assert.match(rule, /The runner restricts walk and discovery to emulator serials\. Do not bypass that restriction/);
  assert.match(rule, /do not change production data/);
  assert.match(rule, /If a prerequisite cannot be reproduced safely, mark the affected case NOT-VERIFIED/);
  assert.match(rule, /npm run ci:local/, 'the rule names the local fast-check command');
  assert.match(rule, /runs the suites `smoke`, `walk` and `discovery`/);
  for (const id of ['walk-preview', 'walk-download', 'walk-run', 'walk-end', 'walk-manual',
    'discovery-offers', 'discovery-moment', 'discovery-active', 'discovery-feedback']) {
    assert.ok(rule.includes('`' + id + '`'), 'manual equivalent missing: ' + id);
  }
  assert.match(rule, /without a fresh position; verify no automatic playback/);
  assert.match(rule, /A UI label such as "playing" alone is not audio proof/);
  assert.match(rule, /record fresh-fix evidence, location listener state and Android\s*audio-player state/, 'GPS and native audio evidence');
  assert.match(rule, /record audible\s*output when the requirement concerns sound output/, 'audible output evidence');
  assert.match(rule, /Observe the no-play intervals from the\s*runner \(1\.5 s during pause, 2\.5 s without a fresh position\) at minimum/, 'minimum no-play intervals');
  assert.match(rule, /the free guide remains visible after selecting 60 minutes/);
  assert.match(rule, /autoplay is suspended even at the next stop with a fresh fix; only explicit Continue clears\s+suspension/);
  assert.match(rule, /Edit to five stars \(revision 2\/score 5\) and verify sent status in the UI/);
  for (const entry of ['AGENTS.md', 'CLAUDE.md', path.join('.cursor', 'rules', 'android-e2e-local.mdc')]) {
    assert.match(fs.readFileSync(path.join(root, entry), 'utf8'), /docs\/agent-rules\/android-e2e-local\.md/, entry + ' must route to the rule');
  }
});

// Keep the requirements in their own sections; whitespace-only edits are harmless.
test('physical Android acceptance retains decision and scenario assertions', () => {
  const rule = fs.readFileSync(path.join(root, 'docs', 'agent-rules', 'android-e2e-local.md'), 'utf8');
  const requireClauses = (start, end, clauses) => {
    const from = rule.indexOf(start);
    const to = rule.indexOf(end, from + start.length);
    assert.ok(from >= 0 && to > from, 'missing section: ' + start);
    const section = rule.slice(from, to).replace(/\s+/g, ' ');
    for (const clause of clauses) {
      assert.ok(section.includes(clause), start + ': missing requirement: ' + clause);
    }
  };

  requireClauses('## 1.', '### Standard Android risk', [
    'changes the device, not the risk threshold or assertions',
    'records the Android impact and reason in the PR',
    'updates the decision after relevant changes to the diff',
    'A reviewer can require smoke and name the scenario at risk',
    'If Android impact cannot be ruled out, use the standard Android checks at minimum',
  ]);
  requireClauses('### Standard Android risk', '### High Android risk', [
    'do not use an older or differently configured build as acceptance proof',
    'Include an ABI supported by the phone',
    'Pair a test phone through Android Wireless Debugging',
    'confirm its serial with `adb devices`',
    'use Metro from the same commit as the APK',
    'If the build, physical device or any required evidence is missing',
    'stop the Metro process started for this session yourself',
    'Record its PID or process handle at launch',
    'verify ownership before stopping it',
    "leave another session's or the user's processes alone",
  ]);
  requireClauses('### High Android risk', '## 2.', [
    'changes startup or bootstrapping, native dependency integration or permissions, shared navigation or persistence',
    'when a reviewer identifies a comparable regression risk',
    'Cover walk or discovery when the change or issue requires those suites',
    'an explicitly selected physical serial',
    'APK, package, fixtures and Metro prerequisites are compatible',
    'A nonzero exit is a failure',
    '`SKIP e2e:android` line is not acceptance',
    'Record each required scenario separately',
    'Resolve a regression before merge',
    'compare it with a fresh `origin/main` build on the physical phone',
    'record both SHAs, both APK SHA-256 values, the logs and the tracking issue',
    'A historical emulator failure is not proof of a false failure, nor does emulator success replace the physical-device result',
  ]);
  requireClauses('## 2.', '### Smoke', [
    'Keep the existing runner and its assertions unchanged',
    'on a dedicated test phone with synthetic test content',
    'Prepare equivalent nearby stops, free and paid guide offers, a collection, a place Moment, a controllable download',
    'an isolated feedback endpoint',
    'keep it isolated from production',
    'Use real movement and fresh location fixes for GPS-dependent cases',
    'do not claim a case passed if the fixture is out of reach',
    'Record any fixture difference and prove it preserves the assertion',
    'If a prerequisite cannot be reproduced safely, mark the affected case NOT-VERIFIED',
  ]);
  requireClauses('### Smoke', '### Walk', [
    'Cold start with no persisted UI locale: confirm the language, check the sheet closes, and reach the map menu',
    'verify the settings piece is enabled, the header has no settings gear, Guides and its hints switch are visible, and Back returns to the menu',
    'open About City, Nearby, Guides and Discovery and return after each',
    'open Nearby, What-to-do and KUDY and return after each',
    'open an unknown deep link and verify Not found and Back',
    'Open missing guide route, Run, place, collection and city Guides links; verify each specific unavailable state',
    'confirm the catalog loads and its fixture guide card is visible',
  ]);
  requireClauses('`walk-preview`', '`walk-download`', [
    'the paid preview has both locked stops',
    'expected text/audio languages (be and en in the runner fixture)',
    'the free preview shows its theme, languages, three unlocked stops and Download',
  ]);
  requireClauses('`walk-download`', '`walk-run`', [
    'Hold one test package response at the test origin and observe its start and completion logs',
    'Start must remain unavailable until the verified package delivery finishes; afterwards it must be enabled',
  ]);
  requireClauses('`walk-run`', '`walk-end`', [
    'Start near stop 1 with fresh GPS',
    'the native location listener starts, autoplay marks stop 1 heard, and manual replay starts actual Android audio',
    'audio and location listener stop; moving to stop 3 while paused must not play audio',
    'listener restarts and a fresh fix at stop 3 plays it out of order, leaving stop 2 unheard',
    'Back returns to preview/Explore without ending the session',
    'the same single session is live, not in history; reopen Run and verify its state',
  ]);
  requireClauses('`walk-end`', '`walk-manual`', [
    'the missed list contains stop 2 but not stops 1 and 3',
    'the same session moves from live to history without duplication',
  ]);
  requireClauses('`walk-manual`', 'For the GPS', [
    'Disable location on the test phone (restore its prior setting afterwards)',
    'without a fresh position; verify no automatic playback, including no playing UI state and no active native audio player',
    'Select stop 2 and explicitly Play; verify actual Android audio starts',
  ]);
  requireClauses('For the GPS', '### Discovery', [
    'record fresh-fix evidence, location listener state and Android audio-player state',
    'alongside the visible UI',
    'A UI label such as "playing" alone is not audio proof',
    'record audible output when the requirement concerns sound output',
    'Observe the no-play intervals from the runner (1.5 s during pause, 2.5 s without a fresh position) at minimum',
  ]);
  requireClauses('`discovery-offers`', '`discovery-moment`', [
    'city offers (free/paid guides, place and collection), paid badge',
    'the free guide remains visible after selecting 60 minutes',
    'Combine that filter with the theme to obtain an empty result and verify empty alternatives; reset filters',
    'Open each preview/detail and return; check the paid preview free-stop count, and verify it does not start a walk',
  ]);
  requireClauses('`discovery-moment`', '`discovery-active`', [
    'Download the free guide, open a nearby place with a published Moment',
    'confirm it is silent before explicit Play',
    'Tap Play and verify its active state and native audio',
  ]);
  requireClauses('`discovery-active`', '`discovery-feedback`', [
    'With a live guide, play the Moment and return to Run',
    'autoplay is suspended even at the next stop with a fresh fix; only explicit Continue clears suspension',
    'Approach a different, uninstalled guide and open its nearby hint: preview only',
    'Back returns to the still-live original session',
    'Explicitly play and mark an original guide story heard',
  ]);
  requireClauses('`discovery-feedback`', 'For placement changes', [
    'open the rating invitation and submit four stars with the synthetic feedback origin unavailable; verify pending delivery',
    'Restore the origin and confirm sent status plus server revision 1/score 4',
    'Edit to five stars (revision 2/score 5) and verify sent status in the UI',
    'delete (revision 3, null score, deleted); verify delivery disappears and there is no public rating',
    'Interrupt only the isolated test endpoint, not the host network or other apps',
  ]);
  requireClauses('For placement changes', '## 3.', [
    'the expected place appears only on its assigned Nearby or Discovery screen',
    'legacy behavior, and guide/collection/detail navigation',
    "Keep the issue's specific acceptance criteria and production-path tests",
  ]);
});

test('scope: docs-only change sets skip, anything else or an unknown set runs', () => {
  assert.equal(androidE2eNeeded(['docs/16_delivery_backlog.md', 'README.md', 'docs/demos/x.md']), false);
  assert.equal(androidE2eNeeded(['docs/agent-tasks/web/G10.02.b.md', 'tools/e2e-android/README.md']), false);
  assert.equal(androidE2eNeeded(['docs/readme.md', 'app/_layout.tsx']), true);
  assert.equal(androidE2eNeeded(['docs/design-qa/baselines/explore.png']), true, 'visual baselines feed visual:check');
  assert.equal(androidE2eNeeded(['.github/workflows/android-e2e.yml']), true);
  assert.equal(androidE2eNeeded(['brand-new-dir/file.ts']), true);
  assert.equal(androidE2eNeeded([]), true);
  assert.equal(androidE2eNeeded(undefined), true);
});

test('scope: missing, zero or malformed SHAs and git failures give an unknown change set', () => {
  const a = 'a'.repeat(40);
  const b = 'b'.repeat(40);
  const neverCalled = () => assert.fail('git must not run for invalid input');
  assert.equal(changedFiles('', b, neverCalled), null);
  assert.equal(changedFiles('0'.repeat(40), b, neverCalled), null);
  assert.equal(changedFiles(a, 'HEAD; rm -rf /', neverCalled), null);
  assert.equal(changedFiles(a, b, () => { throw new Error('bad object'); }), null);
  assert.deepEqual(changedFiles(a, b, (cmd, args) => {
    assert.deepEqual([cmd, args], ['git', ['diff', '--name-only', `${a}...${b}`]]);
    return 'docs/x.md\napp/y.tsx\n';
  }), ['docs/x.md', 'app/y.tsx']);
});

test('scope CLI writes run=false only for a real docs-only diff', () => {
  const script = path.join(root, 'tools', 'ci', 'android-e2e-scope.mjs');
  const { dir, base, docs, app, cleanup } = tempScopeRepo();
  const scope = (base, head) => runScopeScript(dir, script, base, head).output;
  try {
    assert.equal(scope(base, docs), 'run=false\n');
    assert.equal(scope(base, app), 'run=true\n');
    assert.equal(scope('', docs), 'run=true\n', 'an unknown change set must run the suites');
    assert.equal(scope('c'.repeat(40), docs), 'run=true\n', 'a git failure must run the suites');
  } finally {
    cleanup();
  }
});

test('Android E2E frees runner disk space before installing the SDK', () => {
  const { source, workflow } = read('android-e2e.yml');
  const steps = workflow.jobs['smoke-and-walk'].steps;
  const freeIndex = steps.findIndex((step) => step.run?.includes('/usr/share/dotnet'));
  const sdkIndex = steps.findIndex((step) => step.run?.includes('sdkmanager'));
  assert.ok(freeIndex !== -1, 'disk-free step missing');
  assert.ok(sdkIndex !== -1, 'SDK install step missing');
  assert.ok(freeIndex < sdkIndex, 'the disk-free step must run before the SDK install');
  assert.match(source, /df -h/, 'the disk-free step must log disk usage for evidence');
});

test('Android E2E waits up to 20 minutes for a fully booted emulator', () => {
  const { source } = read('android-e2e.yml');
  assert.match(source, /seq 1 240/, 'the boot wait must allow 20 minutes on slow cold boots');
  assert.match(source, /pm path android/, 'the boot wait must confirm the package manager answers, not only sys.boot_completed');
});

test('visual:check runs after the suites and always uploads its report as a non-gating artifact', () => {
  const { source, workflow } = read('android-e2e.yml');
  const steps = workflow.jobs['smoke-and-walk'].steps;
  const suiteIndex = steps.findIndex((step) => step.run?.includes('npm run e2e:android -- --suite "$suite"'));
  const visualIndex = steps.findIndex((step) => step.run?.includes('npm run visual:check'));
  assert.ok(suiteIndex !== -1, 'suites step missing');
  assert.ok(visualIndex > suiteIndex, 'visual:check must run after the e2e suites');
  const visual = steps[visualIndex];
  assert.equal(visual.if, 'always()', 'visual:check must run even when the suites fail');
  assert.match(visual.run, /--out visual-check-report/, 'the report must land in the artifact directory');
  assert.match(visual.run, /tee android-e2e-logs\/visual-check\.log/, 'the verdict log must be captured alongside the other e2e logs');
  assert.match(visual.run, /\|\| visual_status=\$\?/, 'the exit status must be captured, so a failing verdict cannot abort the step before the echo under bash -e');
  // Non-gating while unstable: the last command echoes the recorded status
  // instead of exiting with it, so the step can never fail the job.
  const lastLine = visual.run.trimEnd().split('\n').filter((line) => line.trim()).pop();
  assert.match(lastLine, /^echo /, 'the visual:check step must always end green (non-gating)');
  const uploadIndex = steps.findIndex((step) => step.uses?.startsWith('actions/upload-artifact@') && step.with?.name === 'visual-check-report');
  assert.ok(uploadIndex > visualIndex, 'the report upload must follow the visual:check step');
  const upload = steps[uploadIndex];
  assert.equal(upload.if, 'always()', 'the report artifact must upload on every run outcome');
  assert.match(upload.with.path, /visual-check-report/);
  assert.match(source, /name: visual-check-report/);
});

test('every action in the E2E workflows uses a full commit SHA', () => {
  for (const name of ['web-e2e.yml', 'android-e2e.yml']) {
    const { workflow } = read(name);
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps) {
        if (step.uses) assert.match(step.uses, /^[^@]+@[0-9a-f]{40}$/, `${name}: ${step.uses}`);
      }
    }
  }
});
