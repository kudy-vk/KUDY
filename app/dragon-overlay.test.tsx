// The dragon overlay's trigger and mount behavior — the app-zone render
// suite (it may import controllers): the pure store lifecycle, the mount
// rendering on its own clock with the tap-transparent absolute fill, the
// store-driven restart semantics, what one frame re-renders, and the
// auto-hide at the total duration.
import { afterEach, expect, jest, test } from "@jest/globals";
import { render } from "@testing-library/react-native";
import { act, screen } from "expo-router/testing-library";
import { Dimensions, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { createElement as mockCreateElement } from "react";
import SvgProbe from "react-native-svg";

// The probe for what a frame re-renders. The figure's Svg and the bubble's
// tail Svg are the overlay's two Svg elements, so counting the renders of
// the real Svg (the wrapper hands it its props unchanged) tells the
// figure's tree from the bubble's.
jest.mock("react-native-svg", () => {
  const actual = jest.requireActual<typeof import("react-native-svg")>("react-native-svg");
  const Probe = jest.fn((props: object) => mockCreateElement(actual.default, props));
  return { ...actual, __esModule: true, default: Probe };
});

import { DRAGON_TOTAL_MS, DragonOverlayMount, dragonFramePose, dragonStrings } from "../components/dragon-overlay";
import { tokens } from "../components/design-tokens";
import { dismissDragonReaction, dragonOverlayStore, showDragonCheer, showDragonCurious, showDragonInvite, showDragonSecret, showDragonReaction } from "../controllers/dragon/dragonOverlayController";
import { flatStyle } from "../test/render-helpers";

// The controllable reduced-motion stub of the reanimated stand-in — the seam
// the motion suites flip (app/animated-splash-reduced-motion.test.tsx).
const reducedMotion = useReducedMotion as unknown as { mockReturnValue: (value: boolean) => void };

const svgRenders = SvgProbe as unknown as jest.Mock;
const rendersOf = (testID: string): number =>
  svgRenders.mock.calls.filter(([props]) => (props as { testID?: string }).testID === testID).length;

// The delays the mount's clock asks its frames for. The spy sees every
// setTimeout of the test's threads, delay included, and passes it through to
// the fake clock; the short numeric delays are the clock's own frames.
let timeoutSpy: { mock: { calls: unknown[][] } } | null = null;
const frameDelays = (): number[] =>
  (timeoutSpy?.mock.calls ?? []).map(([, delay]) => delay).filter((delay): delay is number => typeof delay === "number" && delay > 0 && delay <= 40);

afterEach(() => {
  reducedMotion.mockReturnValue(false);
  jest.useRealTimers();
  dismissDragonReaction();
  svgRenders.mockClear();
  if (timeoutSpy) (timeoutSpy as unknown as { mockRestore: () => void }).mockRestore();
  timeoutSpy = null;
});

test("the trigger store restarts a playing reaction and dismisses", () => {
  // A pure store test — no tree is mounted, so no act scopes are involved;
  // bare act() calls here would poison the act environment for the render
  // suites that follow in this file.
  expect(dragonOverlayStore.getState().kind).toBeNull();
  showDragonReaction("invite");
  expect(dragonOverlayStore.getState().kind).toBe("invite");
  expect(dragonOverlayStore.getState().paws).toBe(true);
  // A trigger commits a NEW state object — the identity the mount's clock
  // restarts on — even for the scene already playing. Revert check: a store
  // answering a repeat with its same object leaves the clock running on the
  // old trigger.
  const playing = dragonOverlayStore.getState();
  showDragonReaction("invite");
  expect(dragonOverlayStore.getState()).not.toBe(playing);
  showDragonReaction("secret");
  expect(dragonOverlayStore.getState().kind).toBe("secret");
  // The paws option is per call: the head-only check of one trigger never
  // carries over to the next. Revert check: a store keeping the previous
  // run's paws draws every later scene legless.
  showDragonReaction("invite", { paws: false });
  expect(dragonOverlayStore.getState().paws).toBe(false);
  showDragonReaction("cheer");
  expect(dragonOverlayStore.getState().kind).toBe("cheer");
  expect(dragonOverlayStore.getState().paws).toBe(true);
  dismissDragonReaction();
  expect(dragonOverlayStore.getState().kind).toBeNull();
  // A dismiss on the idle store commits nothing new — the same object comes
  // back, so nothing that subscribes to the store renders for it. Revert
  // check: a dismiss that always commits a new object renders the idle mount
  // on every call.
  const idle = dragonOverlayStore.getState();
  dismissDragonReaction();
  expect(dragonOverlayStore.getState()).toBe(idle);
});

// The NAMED animations (owner's decision of 2026-11-30 —
// docs/design/brand/decisions.md#dragon-option-a): each accepted reaction has
// its own trigger function the future events bind — the generic call stays
// the shared path beneath them.
test("the named animation triggers set their kind and keep the feature off until called", () => {
  expect(dragonOverlayStore.getState().kind).toBeNull();
  showDragonInvite();
  expect(dragonOverlayStore.getState().kind).toBe("invite");
  dismissDragonReaction();
  showDragonCurious();
  expect(dragonOverlayStore.getState().kind).toBe("curious");
  dismissDragonReaction();
  showDragonCheer();
  expect(dragonOverlayStore.getState().kind).toBe("cheer");
  dismissDragonReaction();
  showDragonSecret();
  expect(dragonOverlayStore.getState().kind).toBe("secret");
  dismissDragonReaction();
  expect(dragonOverlayStore.getState().kind).toBeNull();
});

test("the mount renders the overlay and stays tap-transparent", async () => {
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
  // One async act turns both the store commit and its scheduler flush.
  await act(async () => { showDragonReaction("invite"); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // The words read the generated catalogue, the SVG stays text-free.
  expect(screen.getByTestId("dragon-speech").props.accessibilityLiveRegion).toBe("polite");
  const words = screen.getByText(dragonStrings("be").invite);
  expect(words).toBeTruthy();
  // The words are the dragon's voice: the Caveat family token, never the
  // interface font (the font canon: Caveat only for dragon speech), in the
  // mockup's ink — and user-facing Text: capped at the canon's big-text
  // factor (G06.05 — ScaledText, never the raw Text).
  expect(flatStyle(words).fontFamily).toBe(tokens.fontFamilyDragon);
  expect(flatStyle(words).color).toBe("#743d25");
  expect(words.props.maxFontSizeMultiplier).toBe(tokens.fontBigTextFactor);
  // The overlay rides above the screen: absolute fill, no taps ever.
  const overlayStyle = flatStyle(screen.getByTestId("dragon-overlay"));
  expect(overlayStyle.position).toBe("absolute");
  expect(screen.getByTestId("dragon-overlay").props.pointerEvents).toBe("none");
  // The figure is decoration and the words are the content: the SVG is no
  // accessibility element.
  expect(screen.getByTestId("dragon-figure-svg").props.accessible).toBe(false);
  // The secret chain's marks belong to that chain alone.
  expect(screen.queryByTestId("dragon-marker")).toBeNull();
  expect(screen.queryByTestId("dragon-shock")).toBeNull();
  await act(async () => { dismissDragonReaction(); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// The clock belongs to the mount (voka #553: a screen-owned clock re-rendered
// the whole host screen on every sample). Each sample moves the figure inside
// the mount; the host renders for the trigger commit only — never per frame,
// and neither does the figure's Svg tree: its props are stable from frame to
// frame (the pose rides the container above it), so its memo skips the frame.
test("one frame re-renders the pose container alone — the host screen and the figure's tree stay still", async () => {
  jest.useFakeTimers();
  let hostRenders = 0;
  function Host() {
    hostRenders += 1;
    return (
      <View testID="host-screen">
        <DragonOverlayMount store={dragonOverlayStore} locale="be" />
      </View>
    );
  }
  await render(<Host />);
  const rendersAtIdle = hostRenders;
  await act(async () => { showDragonReaction("invite"); });
  const rendersAtTrigger = hostRenders;
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // The trigger mounted the figure's Svg tree once.
  const svgRendersAtTrigger = svgRenders.mock.calls.length;
  expect(rendersOf("dragon-figure-svg")).toBe(1);
  const pose = (): string => JSON.stringify(flatStyle(screen.getByTestId("dragon-figure")).transform);
  const poseAtTrigger = pose();
  // The clock samples at the model's rate — one step every 32 ms — through
  // the whole 720 ms entrance, each step in its own act: the figure takes at
  // least eighteen different poses on the way (a fixed 150 ms pause between
  // steps would give five).
  const poses = new Set<string>([poseAtTrigger]);
  for (let step = 0; step < 45; step += 1) {
    await act(async () => { jest.advanceTimersByTime(16); });
    poses.add(pose());
  }
  expect(poses.size).toBeGreaterThanOrEqual(18);
  // The frame advanced inside the mount …
  expect(pose()).not.toBe(poseAtTrigger);
  // … and the host rendered neither for the trigger nor for a sample.
  expect(rendersAtTrigger).toBe(rendersAtIdle);
  expect(hostRenders).toBe(rendersAtTrigger);
  // The frame re-rendered the overlay (the tail's Svg rode it) …
  expect(svgRenders.mock.calls.length).toBeGreaterThan(svgRendersAtTrigger);
  // … and not the figure's tree: still the trigger's single render.
  expect(rendersOf("dragon-figure-svg")).toBe(1);
  await act(async () => { dismissDragonReaction(); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// A trigger restarts cleanly: it commits a new state object and the mount's
// clock re-runs on it (useDragonOverlayClock) — the same scene's trigger
// pressed again while it plays starts the scene over, the figure back on
// its start pose. Revert check: a store that ignores a trigger for the
// scene already playing leaves the figure mid-entrance.
test("a repeat of the playing scene's trigger restarts it from the start pose", async () => {
  jest.useFakeTimers();
  const { width, height } = Dimensions.get("window");
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  const pose = (): string => JSON.stringify(flatStyle(screen.getByTestId("dragon-figure")).transform);
  await act(async () => { showDragonReaction("invite"); });
  const startPose = JSON.stringify([
    { translateX: (-55 / 344) * width },
    { translateY: (220 / 618) * height },
    { rotate: "0deg" },
    { scale: 1 },
  ]);
  expect(pose()).toBe(startPose);
  await act(async () => { jest.advanceTimersByTime(160); });
  expect(pose()).not.toBe(startPose);
  const playing = dragonOverlayStore.getState();
  // One async act turns both the store commit and its scheduler flush.
  await act(async () => { showDragonReaction("invite"); });
  // The trigger committed a new state object …
  expect(dragonOverlayStore.getState()).not.toBe(playing);
  // … and the figure is back on its start pose.
  expect(pose()).toBe(startPose);
  // … and the restarted scene plays on from there.
  await act(async () => { jest.advanceTimersByTime(32); });
  expect(pose()).not.toBe(startPose);
  await act(async () => { dismissDragonReaction(); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// The auto-hide belongs to the mount's clock and fires at the total
// duration — after the exit has run. Revert checks: a hide at the exit's
// start unmounts the overlay while it is still fading, and a dropped exit
// drop leaves the figure standing at its place mid-exit.
test("the auto-hide waits for the exit to finish and unmounts at the total duration", async () => {
  jest.useFakeTimers();
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => { showDragonReaction("invite"); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // Inside the exit, 120 ms before the total duration: still mounted and
  // mid-fade …
  await act(async () => { jest.advanceTimersByTime(DRAGON_TOTAL_MS - 120); });
  const fading = flatStyle(screen.getByTestId("dragon-overlay"));
  expect(fading.opacity).toBeGreaterThan(0);
  expect(fading.opacity).toBeLessThan(1);
  // … and mid-drop: the figure has fallen below its place.
  const dropping = flatStyle(screen.getByTestId("dragon-figure")).transform as { translateY: number }[];
  expect(dropping[1].translateY).toBeGreaterThan(0);
  // The total duration ends it with nobody calling dismiss.
  await act(async () => { jest.advanceTimersByTime(120 + 32); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// A restart resets the auto-hide with the clock: the cleanup of the clock's
// effect cancels the previous run's hide timer together with its sampler,
// and the new run ends at ITS total duration. Revert checks: a cleanup that
// leaves the earlier hide timer alive ends the restarted scene at the first
// trigger's total duration — a second early; a clock that does not re-run
// on the new state object keeps that same timer for the same reason.
test("a restart cancels the previous run's auto-hide: the scene lives its own full duration", async () => {
  jest.useFakeTimers();
  const restartAt = 1_000;
  // The first run ends 5440 ms after its trigger, the restarted one 5440 ms
  // after the restart — a second later.
  const firstRunEnds = DRAGON_TOTAL_MS;
  const restartedRunEnds = restartAt + DRAGON_TOTAL_MS;
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => { showDragonReaction("invite"); });
  // A second in — the words are up and the scene holds …
  await act(async () => { jest.advanceTimersByTime(restartAt); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // … and the same scene's trigger starts it over.
  await act(async () => { showDragonReaction("invite"); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // 160 ms past the FIRST run's end the restarted scene is still up …
  await act(async () => { jest.advanceTimersByTime(firstRunEnds + 160 - restartAt); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // … and at its own end it leaves with nobody calling dismiss.
  await act(async () => { jest.advanceTimersByTime(restartedRunEnds - (firstRunEnds + 160)); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// The auto-hide counts from the trigger, not from the clock's start: the
// mount's effect may run some milliseconds after the store committed, and the
// scene still ends at its total duration. Revert check: a hide timer of the
// full duration started at the effect keeps the scene up by that gap.
test("the auto-hide counts from the trigger, not from the clock's start", async () => {
  jest.useFakeTimers();
  jest.setSystemTime(50_000);
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => {
    showDragonReaction("invite");
    // The clock's effect runs 40 ms after the trigger committed.
    jest.setSystemTime(50_040);
  });
  // 100 ms before the total duration counted from the trigger: still up …
  await act(async () => { jest.advanceTimersByTime(DRAGON_TOTAL_MS - 40 - 100); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  // … and gone at that duration with nobody calling dismiss.
  await act(async () => { jest.advanceTimersByTime(100); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// The clock schedules every frame from the plan, never a fixed pause after
// the previous tick: a sampling window's end is a frame of its own — 720 ms
// closes the entrance and starts the replica's rise. Revert check: a fixed
// 32 ms after each tick reaches 704 ms and then overshoots that boundary by
// 16 ms, moving every later frame along with it.
test("the clock's frames land on the plan: the step into a window's end is cut short", async () => {
  jest.useFakeTimers();
  timeoutSpy = jest.spyOn(globalThis, "setTimeout") as unknown as { mock: { calls: unknown[][] } };
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => { showDragonReaction("invite"); });
  // Twenty-two frames of 32 ms bring the reaction to 704 ms …
  for (let frame = 0; frame < 22; frame += 1) {
    await act(async () => { jest.advanceTimersByTime(32); });
  }
  expect(frameDelays().at(-1)).toBe(16);
  // … and the window after it steps by the full 32 again.
  await act(async () => { jest.advanceTimersByTime(16); });
  expect(frameDelays().at(-1)).toBe(32);
  await act(async () => { dismissDragonReaction(); });
});

// The cleanup of the clock's effect cancels the sampler together with the
// hide timer: a reaction dismissed mid-run leaves no frame behind — nothing
// keeps re-rendering the idle mount for the rest of the old run. Revert
// check: a cleanup that clears only the hide timer leaves the old sampler
// stepping on to the window's end.
test("a dismiss mid-run cancels the sampler: no frame outlives the reaction", async () => {
  jest.useFakeTimers();
  timeoutSpy = jest.spyOn(globalThis, "setTimeout") as unknown as { mock: { calls: unknown[][] } };
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => { showDragonReaction("invite"); });
  // The entrance samples unbroken: the frames are being scheduled …
  for (let frame = 0; frame < 10; frame += 1) {
    await act(async () => { jest.advanceTimersByTime(32); });
  }
  const scheduledWhilePlaying = frameDelays().length;
  expect(scheduledWhilePlaying).toBeGreaterThan(10);
  await act(async () => { dismissDragonReaction(); });
  const scheduledAtDismiss = frameDelays().length;
  expect(scheduledAtDismiss).toBe(scheduledWhilePlaying);
  // … and none follows the dismiss.
  for (let step = 0; step < 10; step += 1) {
    await act(async () => { jest.advanceTimersByTime(32); });
  }
  expect(frameDelays().length).toBe(scheduledAtDismiss);
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});

// The mount answers the system's reduced-motion setting (#575): the
// preference the hook reads reaches the overlay — the reaction opens on its
// final pose with the replica already visible, the clock samples nothing, and
// the auto-hide still ends it. Revert check: with the mount's preference cut
// off the figure opens on its entrance pose and the replica stays hidden.
test("the mount answers reduced motion with the final pose and no clock", async () => {
  reducedMotion.mockReturnValue(true);
  jest.useFakeTimers();
  const { width, height } = Dimensions.get("window");
  await render(<DragonOverlayMount store={dragonOverlayStore} locale="be" />);
  await act(async () => { showDragonReaction("secret"); });
  const figureTransform = (): string => JSON.stringify(flatStyle(screen.getByTestId("dragon-figure")).transform);
  const final = dragonFramePose("secret", 0, width, height, true);
  const opened = figureTransform();
  expect(opened).toBe(JSON.stringify([
    { translateX: final.figureTranslateX },
    { translateY: final.figureTranslateY + final.exitDropPx },
    { rotate: `${final.figureRotate}deg` },
    { scale: final.figureScale },
  ]));
  expect(flatStyle(screen.getByTestId("dragon-speech")).opacity).toBe(1);
  expect(flatStyle(screen.getByTestId("dragon-shock")).opacity).toBe(1);
  // No sampling while the scene holds: a second of clock adds no render to
  // the trigger's (a sampling loop re-renders the mount per frame) and
  // leaves the final pose standing through a moment where the full motion
  // would be mid-entrance …
  const svgRendersAtTrigger = svgRenders.mock.calls.length;
  expect(svgRendersAtTrigger).toBeGreaterThan(0);
  await act(async () => { jest.advanceTimersByTime(1_000); });
  expect(figureTransform()).toBe(opened);
  expect(svgRenders.mock.calls.length).toBe(svgRendersAtTrigger);
  // … and the auto-hide still waits for the total duration: 120 ms before
  // it the final pose is up, and the total duration ends the reaction.
  await act(async () => { jest.advanceTimersByTime(DRAGON_TOTAL_MS - 1_000 - 120); });
  expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(120 + 32); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});
