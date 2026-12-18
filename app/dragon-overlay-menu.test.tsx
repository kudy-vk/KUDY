// The menu-screen integration of the dragon overlay (renderRouter-only
// suite): the overlay hosts idle without rendering or shifting the menu, and
// the EXPO_PUBLIC_DEMO_MODE trigger row plays the reactions over the same
// screen — each pill its own. Lives in app/ (the render suites there may import controllers; the
// components/ zone stays controller-free — the arch gate) and stays apart
// from the component suite so one render mechanism (the router's) runs per
// jest module — mixing it with plain RNTL render in one file interleaves the
// act scopes.
import { afterEach, afterAll, beforeAll, expect, jest, test } from "@jest/globals";
import { act, fireEvent, renderRouter, screen, within } from "expo-router/testing-library";
// Node's real timers: the worker-health guard below must bypass the globals
// the fake clock replaces.
import { setImmediate as nodeSetImmediate, setTimeout as nodeSetTimeout } from "timers";

import { Dimensions } from "react-native";

// The safe-area stub of app/menu.test.tsx: the trigger row hangs from the
// top inset, and the jest host's own inset is 0 — a row pinned to the
// screen's top edge reads the same there.
let mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock("react-native-safe-area-context", () => ({
  ...(jest.requireActual("react-native-safe-area-context") as Record<string, unknown>),
  useSafeAreaInsets: () => mockInsets,
}));

import { DRAGON_TOTAL_MS, dragonStrings } from "../components/dragon-overlay";
import { DRAGON_MOUTHS, type DragonMouthName } from "../components/dragon-overlay-paths";
import { tokens } from "../components/design-tokens";
import type { DragonReactionKind } from "../contracts/ui-message-types";
import Menu from "./menu";
import { createServices } from "../controllers/createServices";
import { dismissDragonReaction, dragonOverlayStore } from "../controllers/dragon/dragonOverlayController";
import { flatStyle, frameRoutes, layoutWith, svgNodes } from "../test/render-helpers";

afterEach(() => {
  mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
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
    // Each pill is named with the catalogue's own word for its scene and
    // calls its own NAMED animation. The scene is identified by what it
    // draws — the figure box, the mirror, the mouth, the finding of the
    // secret chain — never by the store: a pill wired to a neighbour's
    // reaction commits a kind all the same and draws the wrong dragon.
    const { width } = Dimensions.get("window");
    const words = dragonStrings("be");
    const scenes: readonly (readonly [DragonReactionKind, "demoInvite" | "demoCurious" | "demoCheer" | "demoSecret", number, boolean, DragonMouthName])[] = [
      ["invite", "demoInvite", 244, false, "smile"],
      ["curious", "demoCurious", 244, true, "open"],
      ["cheer", "demoCheer", 275, false, "open"],
      ["secret", "demoSecret", 265, false, "shock"],
    ];
    // A scene plays the figure with its paws — 13 drawn parts (the shock
    // mouth is the one ellipse); the anatomy check alone drops them.
    const drawnParts = () =>
      svgNodes(screen.getByTestId("dragon-figure")).length + svgNodes(screen.getByTestId("dragon-figure"), "RNSVGEllipse").length;
    for (const [scene, word, mockupBox, mirrored, mouth] of scenes) {
      const pill = screen.getByTestId(`btn-dragon-demo-${scene}`);
      expect(within(pill).getByText(words[word])).toBeTruthy();
      // … and is a button named with that word for the reader.
      expect(pill.props.accessibilityRole).toBe("button");
      expect(pill.props.accessibilityLabel).toBe(words[word]);
      // The store commit rides one async act.
      await act(async () => { fireEvent.press(pill); });
      expect(drawnParts()).toBe(13);
      // The mockup box widths are over its 344 px phone.
      expect((flatStyle(screen.getByTestId("dragon-figure")).width as number) / width).toBeCloseTo(mockupBox / 344, 6);
      expect(JSON.stringify(screen.getByTestId("dragon-mirror").props.matrix).includes("-")).toBe(mirrored);
      const mouthParts = svgNodes(screen.getByTestId("dragon-mouth"));
      expect(svgNodes(screen.getByTestId("dragon-mouth"), "RNSVGEllipse")).toHaveLength(mouth === "shock" ? 1 : 0);
      if (mouth !== "shock") expect(mouthParts[0].props.d).toBe(DRAGON_MOUTHS[mouth][0].d);
      expect(screen.queryByTestId("dragon-marker") !== null).toBe(scene === "secret");
    }
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-head-only")); });
    expect(drawnParts()).toBe(9);
    // The anatomy check plays the invite scene legless: the invite box and
    // the smile mouth. Revert check: a pill playing another scene legless
    // draws nine parts all the same.
    expect((flatStyle(screen.getByTestId("dragon-figure")).width as number) / width).toBeCloseTo(244 / 344, 6);
    expect(svgNodes(screen.getByTestId("dragon-mouth"), "RNSVGEllipse")).toHaveLength(0);
    expect(svgNodes(screen.getByTestId("dragon-mouth"))[0].props.d).toBe(DRAGON_MOUTHS.smile[0].d);
    const headOnlyPill = screen.getByTestId("btn-dragon-demo-head-only");
    expect(headOnlyPill.props.accessibilityRole).toBe("button");
    expect(headOnlyPill.props.accessibilityLabel).toBe(words.demoHeadOnly);
    // The head-only check is that one trigger's option: a scene pressed
    // after it plays with its paws again. Revert check: a trigger that keeps
    // the previous run's paws draws every later scene legless.
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-cheer")); });
    expect(drawnParts()).toBe(13);
    // The trigger row never blocks the screen between its buttons …
    expect(screen.getByTestId("dragon-demo-triggers").props.pointerEvents).toBe("box-none");
    // … and floats over the heading: its top edge is the header's minimum
    // height (48) plus 4, counted from the safe-area top.
    const row = flatStyle(screen.getByTestId("dragon-demo-triggers"));
    expect(row.position).toBe("absolute");
    expect(row.top).toBe((flatStyle(screen.getByTestId("screen-Menu")).paddingTop as number) + 52);
    // … as one row, the five pills side by side. Revert check: a column hangs
    // down over the menu instead of riding the heading.
    expect(row.flexDirection).toBe("row");
    // The pills are not the dragon's voice: the label names no family at all
    // — the platform's system font draws it (a demo tool's own look, no
    // mockup surface).
    const pillWords = within(screen.getByTestId("btn-dragon-demo-invite")).getByText(/./);
    expect(flatStyle(pillWords).fontFamily).toBeUndefined();
    // … and scale no further than the canon's big-text factor (G06.05): the
    // label is a ScaledText, never the raw Text.
    expect(pillWords.props.maxFontSizeMultiplier).toBe(tokens.fontBigTextFactor);
    // … and sit on the bubble's tone with transparency — the demo token, not
    // a colour literal in the screen.
    expect(flatStyle(screen.getByTestId("btn-dragon-demo-invite")).backgroundColor).toBe("rgba(250,247,242,0.92)");
  } finally {
    if (demoMode === undefined) delete process.env.EXPO_PUBLIC_DEMO_MODE;
    else process.env.EXPO_PUBLIC_DEMO_MODE = demoMode;
  }
});

// The row hangs from the top SAFE AREA, not from the screen's top edge: on
// a notched phone it sits the same 52 below it. Revert check: a fixed
// `top: 52` reads right on the jest host, whose inset is 0 — only a nonzero
// inset tells the two apart.
test("the trigger row hangs from the safe-area top", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  mockInsets = { top: 50, bottom: 34, left: 0, right: 0 };
  try {
    await renderRouter({ ...frameRoutes(), menu: Menu }, { initialUrl: "/menu" });
    // 50 (the inset) + 48 (the header's minimum height) + 4.
    expect(flatStyle(screen.getByTestId("dragon-demo-triggers")).top).toBe(102);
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

// The overlay and the demo pills speak the interface's locale — the one the
// screen read when it mounted (the idiom of app/menu.test.tsx: services
// with a persisted locale). A mount wired to a fixed locale would answer
// every user in Belarusian with every suite green.
test("the overlay and the demo pills speak the UI locale", async () => {
  const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE;
  process.env.EXPO_PUBLIC_DEMO_MODE = "1";
  try {
    const services = createServices({ uiLocalePersistence: { read: () => "en", write: () => {} } });
    await renderRouter({ ...frameRoutes(), _layout: layoutWith(services), menu: Menu }, { initialUrl: "/menu" });
    const words = dragonStrings("en");
    expect(within(screen.getByTestId("btn-dragon-demo-curious")).getByText(words.demoCurious)).toBeTruthy();
    // The store commit rides one async act.
    await act(async () => { fireEvent.press(screen.getByTestId("btn-dragon-demo-invite")); });
    expect(screen.getByText(words.invite)).toBeTruthy();
    expect(screen.queryByText(dragonStrings("be").invite)).toBeNull();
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
