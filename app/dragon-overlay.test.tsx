// The dragon overlay's trigger and mount behavior — the app-zone render
// suite (it may import controllers): the pure store lifecycle, the mount
// rendering on its own clock with the tap-transparent absolute fill, and the
// store-driven restart semantics.
import { afterEach, expect, jest, test } from "@jest/globals";
import { render } from "@testing-library/react-native";
import { act, screen } from "expo-router/testing-library";
import { Dimensions, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { DRAGON_TOTAL_MS, DragonOverlayMount, dragonFramePose, dragonStrings } from "../components/dragon-overlay";
import { tokens } from "../components/design-tokens";
import { dismissDragonReaction, dragonOverlayStore, showDragonCheer, showDragonCurious, showDragonInvite, showDragonSecret, showDragonReaction } from "../controllers/dragon/dragonOverlayController";
import { flatStyle } from "../test/render-helpers";

// The controllable reduced-motion stub of the reanimated stand-in — the seam
// the motion suites flip (app/animated-splash-reduced-motion.test.tsx).
const reducedMotion = useReducedMotion as unknown as { mockReturnValue: (value: boolean) => void };

afterEach(() => {
  reducedMotion.mockReturnValue(false);
  jest.useRealTimers();
  dismissDragonReaction();
});

test("the trigger store restarts a playing reaction and dismisses", () => {
  // A pure store test — no tree is mounted, so no act scopes are involved;
  // bare act() calls here would poison the act environment for the render
  // suites that follow in this file.
  expect(dragonOverlayStore.getState().kind).toBeNull();
  showDragonReaction("invite");
  expect(dragonOverlayStore.getState().kind).toBe("invite");
  expect(dragonOverlayStore.getState().paws).toBe(true);
  const firstNonce = dragonOverlayStore.getState().nonce;
  showDragonReaction("secret");
  expect(dragonOverlayStore.getState().nonce).toBe(firstNonce + 1);
  showDragonReaction("invite", { paws: false });
  expect(dragonOverlayStore.getState().paws).toBe(false);
  dismissDragonReaction();
  expect(dragonOverlayStore.getState().kind).toBeNull();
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
  expect(screen.getByText(dragonStrings("be").invite)).toBeTruthy();
  // The words are the dragon's voice: the Caveat family token, never the
  // interface font (the font canon: Caveat only for dragon speech).
  expect(flatStyle(screen.getByText(dragonStrings("be").invite)).fontFamily).toBe(tokens.fontFamilyDragon);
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
// the mount; the host renders for the trigger commit only — never per frame.
test("the mount's clock re-renders the overlay alone — the host screen stays still between frames", async () => {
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
  const pose = (): string => JSON.stringify(flatStyle(screen.getByTestId("dragon-figure")).transform);
  const poseAtTrigger = pose();
  await act(async () => { jest.advanceTimersByTime(160); });
  // The frame advanced inside the mount …
  expect(pose()).not.toBe(poseAtTrigger);
  // … and the host rendered neither for the trigger nor for a sample.
  expect(rendersAtTrigger).toBe(rendersAtIdle);
  expect(hostRenders).toBe(rendersAtTrigger);
  await act(async () => { dismissDragonReaction(); });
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
  // No sampling while the scene holds …
  await act(async () => { jest.advanceTimersByTime(200); });
  expect(figureTransform()).toBe(opened);
  // … and the auto-hide still ends the reaction at the total duration.
  await act(async () => { jest.advanceTimersByTime(DRAGON_TOTAL_MS); });
  expect(screen.queryByTestId("dragon-overlay")).toBeNull();
});
