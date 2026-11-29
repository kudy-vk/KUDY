// The menu-screen integration of the dragon overlay (renderRouter-only
// suite): the overlay hosts idle without rendering or shifting the menu, and
// the EXPO_PUBLIC_DEMO_MODE trigger row plays the reactions over the same
// screen. Lives in app/ (the render suites there may import controllers; the
// components/ zone stays controller-free — the arch gate) and stays apart
// from the component suite so one render mechanism (the router's) runs per
// jest module — mixing it with plain RNTL render in one file interleaves the
// act scopes.
import { afterEach, expect, jest, test } from "@jest/globals";
import { act, fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { DRAGON_TOTAL_MS } from "../components/dragon-overlay";
import Menu from "./menu";
import { dismissDragonReaction, dragonOverlayStore } from "../controllers/dragon/dragonOverlayController";
import { flatStyle, frameRoutes, getAllByType } from "../test/render-helpers";

afterEach(() => {
  jest.useRealTimers();
  dismissDragonReaction();
});

function figurePaths(root: { props: unknown } | undefined, type = "RNSVGPath") {
  return root ? getAllByType(root as never, type) : [];
}

test("the menu screen hosts the overlay idle — nothing rendered, nothing shifted", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  delete process.env.EXPO_PUBLIC_DEMO_MODE;
  try {
    await renderRouter({ ...frameRoutes(), menu: Menu }, { initialUrl: "/menu" });
    expect(screen.getByTestId("screen-Menu")).toBeTruthy();
    // Idle: nothing rendered, the menu-background stays fully interactive.
    expect(screen.queryByTestId("dragon-overlay")).toBeNull();
    expect(screen.queryByTestId("dragon-demo-triggers")).toBeNull();
    expect(screen.getByTestId("menu-background").props.pointerEvents).toBe("auto");
    expect(screen.getByTestId("menu-background").props.accessibilityElementsHidden).toBe(false);
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});

test("the demo build shows the trigger row and plays the reactions over the menu", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  try {
    await renderRouter({ ...frameRoutes(), menu: Menu }, { initialUrl: "/menu" });
    expect(screen.getByTestId("dragon-demo-triggers")).toBeTruthy();
    // The demo secret triggers the full chain with the finding marker; the
    // store commit rides one async act.
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-secret")); });
    expect(screen.getByTestId("dragon-overlay")).toBeTruthy();
    expect(screen.getByTestId("dragon-marker")).toBeTruthy();
    expect(screen.getByTestId("dragon-figure")).toBeTruthy();
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-head-only")); });
    expect(figurePaths(screen.getByTestId("dragon-figure"))).toHaveLength(9);
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-invite")); });
    expect(figurePaths(screen.getByTestId("dragon-figure"))).toHaveLength(13);
    // The trigger row never blocks the screen between its buttons.
    expect(screen.getByTestId("dragon-demo-triggers").props.pointerEvents).toBe("box-none");
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});

// The screen-owned sampling clock (the animated-splash driver idiom): one
// clock step moves the peek off its start pose, and the total duration
// dismisses the reaction through the store (which renders synchronously).
// The intermediate beats are pinned by the pure dragonFramePose tests; the
// full on-screen rhythm is verified on the emulator frames (jest's act
// defers the timer-driven state commits of the second+ clock step, so the
// mid-flight poses are not assertable here without faking the clock).
test("the overlay clock moves the peek and auto-dismisses at the total duration", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  jest.useFakeTimers();
  try {
    await renderRouter({ ...frameRoutes(), menu: Menu }, { initialUrl: "/menu" });
    fireEvent.press(screen.getByTestId("btn-dragon-demo-invite"));
    await act(() => { jest.advanceTimersByTime(32); });
    const firstTranslate = (flatStyle(screen.getByTestId("dragon-figure")).transform as { translateX: number }[] | undefined)?.[0]?.translateX;
    // The first clock step already moved the figure off the entrance pose.
    expect(firstTranslate).not.toBe(-0.16 * 344);
    await act(() => { jest.advanceTimersByTime(DRAGON_TOTAL_MS); });
    expect(screen.queryByTestId("dragon-overlay")).toBeNull();
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});
