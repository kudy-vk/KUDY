// The dragon overlay's trigger and mount behavior — the app-zone render
// suite (it may import controllers): the pure store lifecycle, the mount
// rendering on its own clock with the tap-transparent absolute fill, and the
// store-driven restart semantics.
import { afterEach, expect, jest, test } from "@jest/globals";
import { render } from "@testing-library/react-native";
import { act, screen } from "expo-router/testing-library";
import { View } from "react-native";

import { DragonOverlayMount, dragonStrings } from "../components/dragon-overlay";
import { dismissDragonReaction, dragonOverlayStore, showDragonCheer, showDragonCurious, showDragonInvite, showDragonSecret, showDragonReaction } from "../controllers/dragon/dragonOverlayController";
import { flatStyle } from "../test/render-helpers";

afterEach(() => {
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
  // The overlay rides above the screen: absolute fill, no taps ever.
  const overlayStyle = flatStyle(screen.getByTestId("dragon-overlay"));
  expect(overlayStyle.position).toBe("absolute");
  expect(screen.getByTestId("dragon-overlay").props.pointerEvents).toBe("none");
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
