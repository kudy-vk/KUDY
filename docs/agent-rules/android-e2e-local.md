# Android verification for pull requests

This file is the single source of truth for Codex, Claude Code, Cursor, Zcode and any other harness.

Run the normal fast CI checks. On the Linux dev host, run `npm run ci:local` before pushing.
The owner disabled the hosted `android-e2e` workflow on 2026-12-14 ([#627](https://github.com/kudy-vk/KUDY/issues/627#issuecomment-7711017298)).
Do not dispatch or re-enable it. The workflow file and its wiring tests remain for reference.
Neither hosted nor local emulator E2E is required for merge. Android acceptance uses a physical Android device.
All other required CI checks, web E2E, branch protection, Voka and Judge remain mandatory.

On docs-only changes (`tools/ci/docs-only-scope.mjs`), CI skips the code gates while
`tests`, `gitleaks` and `guard-required-checks` still run.

## 1. Choose Android checks from the PR diff

The owner decision of 2026-11-26 makes Android smoke a pre-merge requirement for high-risk PRs;
the 2026-12-14 decision changes the device, not the risk threshold or assertions.
The author records the Android impact and reason in the PR's Verification section and updates
the decision after relevant changes to the diff. A reviewer can require smoke and name the
scenario at risk.

### No Android impact

Use the normal CI checks. Examples include prose, unattached design mockups and web-only code
with no change to shared code, dependencies or data consumed by Android. If Android impact
cannot be ruled out, use the standard Android checks at minimum.

### Standard Android risk

Build the APK from the exact current PR HEAD using the [local Android build instructions](../development_setup.md)
or a verified remote build. Record the build provenance: clean checkout, build configuration,
full commit SHA and SHA-256 APK. A build service's commit label alone does not establish that
uncommitted source or configuration changes were absent. Verify that the installed APK matches
the recorded artifact; do not use an older or differently configured build as acceptance proof.
Include an ABI supported by the phone. Pair a test phone through Android Wireless Debugging and
confirm its serial with `adb devices`. Install the APK on that physical device:

```sh
adb -s <phone-serial> install -r <apk-path>
```

A signature mismatch is a blocker; do not uninstall or clear existing data without the owner's
explicit permission. Launch KUDY and exercise the changed scenario. For a dev-client build,
use Metro from the same commit as the APK. Record the full commit SHA, SHA-256 APK, device model,
Android version, build provenance, each scenario, expected and actual result, and links to
redacted logs/screenshots or other direct evidence in the PR. If the build, physical device or
any required evidence is missing, record `Android device: NOT-VERIFIED (<reason>)`, not PASS.
A failed scenario is FAIL, not NOT-VERIFIED. Required Android acceptance that is FAIL or
NOT-VERIFIED blocks merge. A new HEAD requires fresh evidence for that HEAD.

Metro is a long-running service, not a test whose exit signals completion. Run the
device checks while it is running; as soon as the checks finish or are blocked,
stop the Metro process started for this session yourself instead of waiting for
its timeout. Record its PID or process handle at launch, verify ownership before
stopping it, and leave another session's or the user's processes alone.

### High Android risk

Use the physical device checks above and require Android smoke before merge when the diff materially
changes startup or bootstrapping, native dependency integration or permissions, shared navigation
or persistence, or when a reviewer identifies a comparable regression risk. Cite the code path
and the behavior at risk. Cover walk or discovery when the change or issue requires those suites.
Smoke can be run with the existing runner on an explicitly selected physical serial when its
APK, package, fixtures and Metro prerequisites are compatible:

```sh
npm run e2e:android -- --suite smoke --serial <phone-serial> --apk <apk-path>
```

Otherwise use the manual smoke scenarios below. A nonzero exit is a failure; a
`SKIP e2e:android` line is not acceptance. Record each required scenario separately.
Resolve a regression before merge. If a scenario fails, compare it with a fresh
`origin/main` build on the physical phone. For a failure on both revisions, record both SHAs,
both APK SHA-256 values, the logs and the tracking issue. Keep the failure visible for the merge
decision. A historical emulator failure is not proof of a false failure, nor does emulator
success replace the physical-device result.

## 2. Physical device scenario equivalents

Keep the existing runner and its assertions unchanged: [smoke](../../tools/e2e-android/run-e2e.mjs),
[walk](../../tools/e2e-android/walk.mjs), and [discovery](../../tools/e2e-android/discovery.mjs).
The runner restricts walk and discovery to emulator serials. Do not bypass that restriction.
Use the equivalent manual cases on a dedicated test phone with synthetic test content;
do not change production data. Prepare equivalent nearby stops, free and paid guide offers,
a collection, a place Moment, a controllable download and an isolated feedback endpoint.
Use the [synthetic origin](../../tools/e2e-origin/serve-e2e-origin.mjs) and its fixture options
(`--packages`, `--fault`, `--stall-ms`) where compatible; keep it isolated from production.
Use real movement and fresh location fixes for GPS-dependent cases; do not claim a case passed
if the fixture is out of reach. Record any fixture difference and prove it preserves the assertion.
If a prerequisite cannot be reproduced safely, mark the affected case NOT-VERIFIED.

### Smoke (manual alternative)

- Cold start with no persisted UI locale: confirm the language, check the sheet closes, and reach
  the map menu. Open Settings → KUDY; verify the settings piece is enabled, the header has no
  settings gear, Guides and its hints switch are visible, and Back returns to the menu.
- From the menu, open About City, Nearby, Guides and Discovery and return after each. From Explore,
  open Nearby, What-to-do and KUDY and return after each.
- On a running app, open an unknown deep link and verify Not found and Back. Open missing guide
  route, Run, place, collection and city Guides links; verify each specific unavailable state.
- With the synthetic origin available, confirm the catalog loads and its fixture guide card is visible.

### Walk (manual equivalent)

1. `walk-preview`: Open Explore and Guides. Check the paid preview has both locked stops and
   the expected text/audio languages (be and en in the runner fixture); the free preview shows its theme, languages, three unlocked
   stops and Download.
2. `walk-download`: Hold one test package response at the test origin and observe its start and
   completion logs. Start must remain unavailable until the verified package delivery finishes;
   afterwards it must be enabled.
3. `walk-run`: Start near stop 1 with fresh GPS. Verify the native location listener starts,
   autoplay marks stop 1 heard, and manual replay starts actual Android audio. Pause during
   playback: audio and location listener stop; moving to stop 3 while paused must not play audio.
   Resume: listener restarts and a fresh fix at stop 3 plays it out of order, leaving stop 2 unheard.
   Back returns to preview/Explore without ending the session. In KUDY verify the same single
   session is live, not in history; reopen Run and verify its state.
4. `walk-end`: End and confirm; the missed list contains stop 2 but not stops 1 and 3. Verify
   the same session moves from live to history without duplication.
5. `walk-manual`: Disable location on the test phone (restore its prior setting afterwards).
   Start a new walk without a fresh position; verify no automatic playback, including no playing UI state and no active
   native audio player. Select stop 2 and explicitly Play; verify actual Android audio starts.

For the GPS and audio assertions, record fresh-fix evidence, location listener state and Android
audio-player state (for example app-attributed `dumpsys location`/AppOps and `dumpsys audio`)
alongside the visible UI. A UI label such as "playing" alone is not audio proof; record audible
output when the requirement concerns sound output. Observe the no-play intervals from the
runner (1.5 s during pause, 2.5 s without a fresh position) at minimum.

### Discovery (manual equivalent)

1. `discovery-offers`: Verify city offers (free/paid guides, place and collection), paid badge,
   the 60-minute filter: the free guide remains visible after selecting 60 minutes. Combine
   that filter with the theme to obtain an empty result and verify empty alternatives; reset filters. Open each preview/detail and return; check the paid
   preview free-stop count, and verify it does not start a walk.
2. `discovery-moment`: Download the free guide, open a nearby place with a published Moment and
   confirm it is silent before explicit Play. Tap Play and verify its active state and native audio.
3. `discovery-active`: With a live guide, play the Moment and return to Run. Confirm guide
   autoplay is suspended even at the next stop with a fresh fix; only explicit Continue clears
   suspension. Approach a different, uninstalled guide and open its nearby hint: preview only,
   Back returns to the still-live original session. Explicitly play and mark an original guide story heard.
4. `discovery-feedback`: End that guide, open the rating invitation and submit four stars with
   the synthetic feedback origin unavailable; verify pending delivery. Restore the origin and
   confirm sent status plus server revision 1/score 4. Edit to five stars (revision 2/score 5) and verify sent status in the UI;
   delete (revision 3, null score, deleted); verify delivery disappears and there is no public rating.
   Interrupt only the isolated test endpoint, not the host network or other apps.

For placement changes, also verify the expected place appears only on its assigned Nearby or
Discovery screen, legacy behavior, and guide/collection/detail navigation. Keep the issue's
specific acceptance criteria and production-path tests.

## 3. Optional local emulator diagnostics

The commands below are retained for diagnostic reproduction only, when the owner explicitly requests
an emulator experiment. They are not Android acceptance and not a merge prerequisite.
Use `npm run e2e:android:local` only for such a diagnostic. The runner's
`tools/ci/android-e2e-scope.mjs` check skips documentation-only diffs within that command.

- `npm run e2e:android:local` runs its own scope check. On `run=false` it prints that and exits 0. On `run=true` it builds the debug APK for the exact HEAD, boots the AVD `kudy-ci` (pixel_5, android-35 emulator image; the build still uses platforms/build-tools 36) with CI's flags except guest RAM (see the Setup bullet in `docs/development_setup.md`) and KVM, runs the suites `smoke`, `walk` and `discovery`, then the non-gating `visual:check`, and prints one summary line: `Android E2E: passed on <sha>`, `Android E2E: failed (<suite>) on <sha>` or `Android E2E: NOT-VERIFIED (<reason>)`. A `SKIP e2e:android` line is never a pass — it becomes `NOT-VERIFIED`.
- Linux SDK preflight reads `--sdk` or `ANDROID_HOME`; it does not discover `~/Android/Sdk` and does not read `ANDROID_SDK_ROOT`. If the shell did not load the Android environment, pass the installed SDK explicitly, for example `npm run e2e:android:local -- --sdk "$HOME/Android/Sdk"`. The runner finds JDK 17 under `$KUDY_ANDROID_ROOT/java` when available; otherwise pass `--jdk <absolute-path-to-jdk-17>`. A missing-SDK `NOT-VERIFIED` is an environment setup result, not an E2E pass or product failure.
- Keep the default `$KUDY_ANDROID_ROOT/build` when possible: it retains the Gradle cache between runs. Use `--build-root` only when another build location is required, and prefer an existing persistent directory over creating a fresh empty cache for each check.
- Exit codes: 0 — passed (or not needed); 1 — a failed suite; 2 — usage; 3 — NOT-VERIFIED; 4 — the host is locked by another run.
- One run at a time per host (the runner enforces it): a host lock in `$KUDY_ANDROID_ROOT` (default `~/KUDY-Android`) with the checkout-lock policy — a stale lock is reported, never taken over. The runner boots its own emulator and never reuses or kills one it did not start: a coexisting foreign emulator (another session's) is left alone and the suites are pinned to the runner's own serial. Real conflicts still refuse the run: a busy Metro or origin port (8083/8792) is a named refusal, never a kill.
- Setup (JDK 17, SDK system image, AVD, KVM, Chromium): the Linux section of `docs/development_setup.md`. The local boot deviates from CI's flags in one evidence-based way — guest RAM 4096 instead of 2048, the value every android-35 evidence run used (the previous android-36 image ANR'd SystemUI under app load at any RAM and is dropped — see the section in `docs/development_setup.md`). RAM does not change rendered pixels, so `visual:check` baseline parity is unaffected.
- One command, two host runners: `e2e:android:local` is `tools/ci/android-e2e-local.mjs` — on Windows it runs #124's Windows path (drive D: layout, exit codes 0/1/64/75/86), on Linux it delegates to `tools/e2e-android/run-local.mjs` with the exit codes above.
