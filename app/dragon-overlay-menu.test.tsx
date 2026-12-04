// The menu-screen integration of the dragon overlay (renderRouter-only
// suite): the overlay hosts idle without rendering or shifting the menu, and
// the EXPO_PUBLIC_DEMO_MODE trigger row plays the reactions over the same
// screen. Lives in app/ (the render suites there may import controllers; the
// components/ zone stays controller-free — the arch gate) and stays apart
// from the component suite so one render mechanism (the router's) runs per
// jest module — mixing it with plain RNTL render in one file interleaves the
// act scopes.
import { afterEach, afterAll, beforeAll, expect, jest, test } from "@jest/globals";
import { act, fireEvent, renderRouter, screen, within } from "expo-router/testing-library";
// Node's real timers: the worker-health guard below must bypass the globals
// the fake clock replaces.
import { setImmediate as nodeSetImmediate, setTimeout as nodeSetTimeout } from "timers";

import { DRAGON_TOTAL_MS } from "../components/dragon-overlay";
import { tokens } from "../components/design-tokens";
import Menu from "./menu";
import { createServices } from "../controllers/createServices";
import { dismissDragonReaction, dragonOverlayStore } from "../controllers/dragon/dragonOverlayController";
import { flatStyle, frameRoutes, layoutWith, svgNodes } from "../test/render-helpers";

afterEach(() => {
  jest.useRealTimers();
  dismissDragonReaction();
});

// Worker-health guard (the CI `tests (22)` failure of 2026-11-30). React
// Native's StatusBar pairs setImmediate() and clearImmediate() across frames,
// so a fake-timer test must unmount its tree while its fake timers are still
// installed. A pending fake setImmediate handle that reaches the REAL
// clearImmediate() makes Node 22 drop its immediate count without removing
// anything from the queue; from then on the worker skips every lone
// immediate — and jest ends each test file on one (jest-runner runTest.js),
// so the file never completes: the job dies by its timeout, the failure
// pinned to whichever suite runs next. The guard keeps such a handle away
// from the real queue, names the call site and fails the file there instead.
// The un-awaited-event form of the clock test below trips it.
const foreignClearImmediateHandles: string[] = [];
const realClearImmediate = globalThis.clearImmediate;

function isNodeImmediate(handle: unknown): boolean {
  return handle !== null && typeof handle === "object" && (handle as { constructor?: { name?: string } }).constructor?.name === "Immediate";
}

// A lone real immediate must fire on its own: with the count corrupted it
// only runs once another immediate is queued, which this check never does.
function loneImmediateFires(waitMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    let fired = false;
    nodeSetImmediate(() => {
      fired = true;
    });
    nodeSetTimeout(() => {
      // One more full loop turn: a healthy loop runs the check phase right
      // after this timer, on a stalled runner too.
      nodeSetTimeout(() => resolve(fired), 0);
    }, waitMs);
  });
}

// Checked twice: a busy runner may delay one turn, a stalled queue never
// runs a lone immediate at all.
async function loneImmediateEverFires(): Promise<boolean> {
  for (const waitMs of [1_000, 3_000]) {
    if (await loneImmediateFires(waitMs)) return true;
  }
  return false;
}

beforeAll(() => {
  // Installed before any useFakeTimers(): the fake clock takes it for the
  // original and restores it on useRealTimers().
  globalThis.clearImmediate = ((handle: unknown) => {
    if (handle != null && !isNodeImmediate(handle)) {
      // A description, never the handle itself: the fake-timer object does
      // not belong in a failure message.
      const keys = Object.keys(handle as object).join(",");
      const site = (new Error("clearImmediate").stack ?? "").split("\n").slice(2, 6).map((line) => line.trim().replace(/^at /, "")).join(" <- ");
      foreignClearImmediateHandles.push(`{${keys}} <- ${site}`);
      // Nothing of this handle sits in Node's queue: forwarding it is the
      // corruption itself.
      return;
    }
    return realClearImmediate(handle as NodeJS.Immediate);
  }) as typeof globalThis.clearImmediate;
});

afterAll(async () => {
  try {
    // Commits deferred past the suites' cleanups flush on the next turns.
    await new Promise<void>((resolve) => {
      nodeSetTimeout(resolve, 50);
    });
    expect(foreignClearImmediateHandles).toEqual([]);
    const fires = await loneImmediateEverFires();
    // Straight to the worker's stderr: on a stalled queue the file never
    // returns from this hook, and jest prints none of its failures.
    if (!fires) process.stderr.write("[worker-health] a lone setImmediate did not fire — the jest worker's immediate queue is stalled; the suites after this one in the same worker will hang.\n");
    expect(fires).toBe(true);
  } finally {
    globalThis.clearImmediate = realClearImmediate;
  }
});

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
    expect(svgNodes(screen.getByTestId("dragon-figure"))).toHaveLength(9);
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-invite")); });
    expect(svgNodes(screen.getByTestId("dragon-figure"))).toHaveLength(13);
    // The trigger row never blocks the screen between its buttons.
    expect(screen.getByTestId("dragon-demo-triggers").props.pointerEvents).toBe("box-none");
    // The pills speak the interface's font — Caveat stays the dragon's voice alone.
    const pillWords = within(screen.getByTestId("btn-dragon-demo-invite")).getByText(/./);
    expect(flatStyle(pillWords).fontFamily).not.toBe(tokens.fontFamilyDragon);
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});

// The row belongs to the assembled screen: on a first run (no locale cached
// yet) the language sheet is up, and the demo build shows no triggers over it.
test("the demo build shows no trigger row while the onboarding sheet is up", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  try {
    const services = createServices({ uiLocalePersistence: { read: () => null, write: () => {} } });
    await renderRouter({ ...frameRoutes(), _layout: layoutWith(services), menu: Menu }, { initialUrl: "/menu" });
    expect(screen.getByTestId("language-onboarding-sheet")).toBeTruthy();
    expect(screen.queryByTestId("dragon-demo-triggers")).toBeNull();
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});

// The mount's sampling clock (the animated-splash driver idiom): one clock
// step moves the peek off its start pose, and the total duration dismisses
// the reaction through the store (which renders synchronously). Every event
// and every clock step rides its own awaited async act: an un-awaited event
// followed by a timer-advancing act interleaves React's act scopes and
// defers the tree's unmount past the fake-timer phase (the worker-health
// guard above). The intermediate beats are pinned by the pure
// dragonFramePose tests; the full on-screen rhythm is verified on the device
// frames.
test("the overlay clock moves the peek and auto-dismisses at the total duration", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  jest.useFakeTimers();
  try {
    await renderRouter({ ...frameRoutes(), menu: Menu }, { initialUrl: "/menu" });
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-invite")); });
    const translateX = () => (flatStyle(screen.getByTestId("dragon-figure")).transform as { translateX: number }[])[0].translateX;
    const poseAtTrigger = translateX();
    await act(async () => { jest.advanceTimersByTime(32); });
    // One clock step moved the figure off the pose the trigger rendered.
    // Compared with that pose itself, not with a mockup number: the pose
    // scales with the test window's width, and a dead clock leaves it equal.
    expect(translateX()).not.toBe(poseAtTrigger);
    await act(async () => { jest.advanceTimersByTime(DRAGON_TOTAL_MS); });
    expect(screen.queryByTestId("dragon-overlay")).toBeNull();
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});
