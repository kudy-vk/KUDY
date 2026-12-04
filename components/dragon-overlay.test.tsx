// The dragon-overlay integration (2026-11-29, option A): the anatomy and
// motion contracts of the accepted set, pinned so a revert fails — the ONE
// Svg with the manifest viewBox, the layer order with the legs last, the
// solid chin without paws, the three mouths, the mockup's reaction beats,
// the sampling windows, the trigger store lifecycle, and the over-screen
// safety (pointerEvents none, absolute fill — no layout slot, no taps).
// The words render through the generated catalogue with the be fallback.
import { expect, jest, test } from "@jest/globals";
import { render } from "@testing-library/react-native";
import { screen } from "expo-router/testing-library";

import {
  DRAGON_TOTAL_MS,
  DragonFigure,
  DragonOverlay,
  dragonFigureBox,
  dragonFramePose,
  dragonStrings,
  nextDragonSampleMs,
} from "./dragon-overlay";
import { DRAGON_LAYER_ORDER, DRAGON_LAYERS, DRAGON_MOUTHS, type DragonLayerName, type DragonMouthName } from "./dragon-overlay-paths";
import { DRAGON_STRINGS } from "./dragon-strings.generated";
import type { DragonReactionKind } from "../contracts/ui-message-types";
import { COMPLETE_UI_LOCALES } from "../contracts/ui-locales";
import { flatStyle, svgNodes } from "../test/render-helpers";

// The accepted set's chin path, verbatim (option-a-components/chin.svg): ONE
// closed contour, no cutout. Pinned as a literal — a cutout edit in the
// layer data must fail here, which reading the value back from the module
// under test never would.
const CHIN_D = "M170 680 C330 650 620 680 790 690 L806 823 C740 920 625 958 520 954 C385 951 255 852 170 680Z";

// The mockup's beats (body-options.html), screen 344×618 like the mockup phone.
const W = 344;
const H = 618;

test("the figure is one Svg with the manifest viewBox and the manifest layer order, legs last", async () => {
  await render(<DragonFigure mouth="smile" paws mirrored={false} />);
  const svg = screen.getByTestId("dragon-figure-svg");
  // The jest host flattens viewBox into its four components — 0 0 1024 1024.
  expect([svg.props.minX, svg.props.minY, svg.props.vbWidth, svg.props.vbHeight]).toEqual([0, 0, 1024, 1024]);
  const paths = svgNodes(svg);
  // hornNear, hornFar, chin, face, eyeWhites, pupils, jaw, eyeRim, smile +
  // two legs (fill + toe strokes each). The shock mouth would be the one
  // ellipse instead of a path.
  expect(paths).toHaveLength(13);
  expect(svgNodes(svg, "RNSVGEllipse")).toHaveLength(0);
  // The manifest order: the first rendered path is the near horn, the last
  // two rendered paths are the right leg's fill and its toe strokes (the
  // jest host preprocesses fill/stroke strings, so the legs are pinned by
  // their verbatim d values).
  expect(paths[0].props.d).toBe((DRAGON_LAYERS.hornNear[0].d as string));
  expect(paths[paths.length - 2].props.d).toBe((DRAGON_LAYERS.legRight[0].d as string));
  expect(paths[paths.length - 1].props.d).toBe((DRAGON_LAYERS.legRight[1].d as string));
  // The art tones stay the accepted set's: pinned at the data source (the
  // rendered pixels are verified on the emulator frames).
  expect(DRAGON_LAYERS.chin[0].fill).toBe("#e4bd8f");
  expect(DRAGON_LAYERS.legLeft[0].fill).toBe("#a85f35");
  expect(DRAGON_MOUTHS.smile[0].stroke).toBe("#2e150b");
  // DRAGON_LAYER_ORDER is the render sequence — reverting it moves a layer
  // in front of another (the mouth would hide behind the eye rim).
  expect(DRAGON_LAYER_ORDER.slice(0, 8)).toEqual(["hornNear", "hornFar", "chin", "face", "eyeWhites", "pupils", "jaw", "eyeRim"]);
});

test("the rendered nodes follow the manifest order — the mouth sits between the jaw and the eye rim", async () => {
  // Read the SVG tree itself, not the order array: a mouth drawn over the eye
  // rim keeps the array intact and only shows in the node sequence.
  const dOf = (parts: readonly { d?: string }[]): string[] => parts.map((part) => part.d as string);
  const renderedDs = (): string[] => svgNodes(screen.getByTestId("dragon-mirror")).map((path) => (path.props as { d: string }).d);
  const headLayers: readonly DragonLayerName[] = ["hornNear", "hornFar", "chin", "face", "eyeWhites", "pupils", "jaw"];
  const head = headLayers.flatMap((name) => DRAGON_LAYERS[name]);
  const withPaws = await render(<DragonFigure mouth="open" paws mirrored={false} />);
  expect(renderedDs()).toEqual([
    ...dOf(head), ...dOf(DRAGON_MOUTHS.open), ...dOf(DRAGON_LAYERS.eyeRim), ...dOf(DRAGON_LAYERS.legLeft), ...dOf(DRAGON_LAYERS.legRight),
  ]);
  // Without paws the same sequence ends at the eye rim.
  await withPaws.unmount();
  await render(<DragonFigure mouth="smile" paws={false} mirrored />);
  expect(renderedDs()).toEqual([...dOf(head), ...dOf(DRAGON_MOUTHS.smile), ...dOf(DRAGON_LAYERS.eyeRim)]);
});

test("the chin stays solid without paws and the legs both vanish", async () => {
  await render(<DragonFigure mouth="smile" paws={false} mirrored={false} />);
  const svg = screen.getByTestId("dragon-figure-svg");
  const paths = svgNodes(svg);
  expect(paths).toHaveLength(9);
  // The accepted contour, unchanged: ONE closed subpath. A second subpath
  // (a cutout for the legs), a reshaped edge or an extra chin element fails
  // the literal.
  expect(DRAGON_LAYERS.chin).toHaveLength(1);
  expect(DRAGON_LAYERS.chin[0].d).toBe(CHIN_D);
  expect(CHIN_D.match(/M/g)).toHaveLength(1);
  expect(CHIN_D.endsWith("Z")).toBe(true);
  expect(paths.filter((path) => (path.props as { d: string }).d === CHIN_D)).toHaveLength(1);
  // No leg geometry anywhere in the head-only figure.
  const legDs = [...DRAGON_LAYERS.legLeft, ...DRAGON_LAYERS.legRight].map((part) => part.d as string);
  for (const path of paths) expect(legDs).not.toContain((path.props as { d: string }).d);
});

test("the mouth switches between the three prepared expressions", async () => {
  await render(<DragonFigure mouth="shock" paws mirrored={false} />);
  const shockSvg = screen.getByTestId("dragon-figure-svg");
  expect(svgNodes(shockSvg, "RNSVGEllipse")).toHaveLength(1);
  expect(svgNodes(shockSvg)).toHaveLength(12);
  const smileMouth = DRAGON_MOUTHS.smile[0].d as string;
  const openMouth = DRAGON_MOUTHS.open[0].d as string;
  expect(smileMouth).not.toBe(openMouth);
});

test("the mirror flips the whole figure as one group", async () => {
  const plain = await render(<DragonFigure mouth="smile" paws mirrored={false} />);
  const plainMatrix = JSON.stringify(screen.getByTestId("dragon-mirror").props.matrix);
  await plain.unmount();
  await render(<DragonFigure mouth="smile" paws mirrored />);
  const mirroredMatrix = JSON.stringify(screen.getByTestId("dragon-mirror").props.matrix);
  // One flip for the whole head with its paws — the host group carries the
  // mirrored matrix.
  expect(mirroredMatrix).not.toBe(plainMatrix);
  expect(mirroredMatrix).toContain("-");
});

// Each scene carries the mockup's expression, and only the curious one is
// mirrored (the splash's facing idiom). The pose model never looks at the
// figure, so a scene drawn with another mouth or unmirrored passes every
// beat test — the rendered tree is what pins it.
test("every scene carries its mockup mouth; only the curious one is mirrored", async () => {
  const scenes: readonly (readonly [DragonReactionKind, DragonMouthName])[] = [
    ["invite", "smile"],
    ["curious", "open"],
    ["cheer", "open"],
    ["secret", "shock"],
  ];
  for (const [kind, mouth] of scenes) {
    await render(
      <DragonOverlay kind={kind} paws startedAt={1_000} now={2_000} width={W} height={H} reduceMotion={false} speech={dragonStrings("en")} />,
    );
    const mouthNode = screen.getByTestId("dragon-mouth");
    // The shock mouth is the figure's one ellipse; the other two are paths.
    expect(svgNodes(mouthNode, "RNSVGEllipse")).toHaveLength(mouth === "shock" ? 1 : 0);
    if (mouth !== "shock") expect(svgNodes(mouthNode)[0].props.d).toBe(DRAGON_MOUTHS[mouth][0].d);
    const mirrored = JSON.stringify(screen.getByTestId("dragon-mirror").props.matrix).includes("-");
    expect(mirrored).toBe(kind === "curious");
  }
});

test("invite peeks from below on the mockup's beat and settles breathing", () => {
  const atStart = dragonFramePose("invite", 0, W, H);
  expect(atStart.figureTranslateX).toBeCloseTo(-55, 0);
  expect(atStart.figureTranslateY).toBeCloseTo(220, 0);
  const settled = dragonFramePose("invite", 900, W, H);
  expect(settled.figureTranslateX).toBe(0);
  expect(settled.figureTranslateY).toBe(0);
  // The breathing hold scales past 1 after the peek settles.
  expect(settled.figureScale).toBeGreaterThan(1);
  // The speech arrives with its own beat: hidden before, risen in after.
  expect(dragonFramePose("invite", 700, W, H).speechOpacity).toBe(0);
  expect(dragonFramePose("invite", 1_070, W, H).speechOpacity).toBe(1);
  expect(dragonFramePose("invite", 700, W, H).speechRisePx).toBeGreaterThan(
    dragonFramePose("invite", 1_070, W, H).speechRisePx,
  );
});

test("curious enters from the right on its own beat", () => {
  const atStart = dragonFramePose("curious", 0, W, H);
  expect(atStart.figureTranslateX).toBeCloseTo(210, 0);
  expect(atStart.figureTranslateY).toBeCloseTo(22, 0);
  expect(dragonFramePose("curious", 720, W, H).figureTranslateX).toBe(0);
});

test("cheer uses the bigger plan from below", () => {
  const pose = dragonFramePose("cheer", 900, W, H);
  expect(pose.figureTranslateX).toBe(0);
  expect(pose.figureScale).toBeGreaterThan(1);
});

// The mockup's boxes on its 344×618 phone (body-options.html): invite
// (-37, 244); curious `right: -45px` → left 145; cheer centered; secret
// `right: -49px` → left 128. The two right-side dragons are cut by the
// screen edge and start their entrance fully beyond it — a box moved left
// (voka #569) shows the dragon before its beat and drags it over the finding.
test("the figure boxes sit where the mockup puts them and the right-side entrances start hidden", () => {
  const boxIs = (kind: "invite" | "curious" | "cheer" | "secret", left: number, width: number) => {
    const box = dragonFigureBox(kind, W);
    expect(box.left).toBeCloseTo(left, 10);
    expect(box.width).toBeCloseTo(width, 10);
  };
  boxIs("invite", -37, 244);
  boxIs("curious", 145, 244);
  boxIs("cheer", (W - 275) / 2, 275);
  boxIs("secret", 128, 265);
  for (const kind of ["curious", "secret"] as const) {
    const box = dragonFigureBox(kind, W);
    // The right edge lies beyond the screen: the dragon is cut by it …
    expect(box.left + box.width).toBeGreaterThan(W);
    // … and the entrance starts with the whole box past the right edge.
    expect(box.left + dragonFramePose(kind, 0, W, H).figureTranslateX).toBeGreaterThanOrEqual(W);
  }
  // Every box scales with the screen width: the same fractions on a wide one.
  expect(dragonFigureBox("secret", 1080).left).toBeCloseTo((128 / 344) * 1080, 6);
  expect(dragonFigureBox("secret", 1080).width).toBeCloseTo((265 / 344) * 1080, 6);
});

test("the secret chain plays the mockup's beats: finding, dragon, recoil, replica", () => {
  // The finding pops first, before the dragon has even started entering.
  expect(dragonFramePose("secret", 100, W, H).markerOpacity).toBe(0);
  expect(dragonFramePose("secret", 610, W, H).markerOpacity).toBe(1);
  expect(dragonFramePose("secret", 100, W, H).figureTranslateX).toBeCloseTo(240, 0);
  expect(dragonFramePose("secret", 100, W, H).figureTranslateY).toBeCloseTo(-35, 0);
  // The dragon enters exactly on its beat: still at the start pose on
  // 620 ms, already moving one millisecond later (the resting pose further
  // on is eased, so it alone would not notice a shifted beat).
  expect(dragonFramePose("secret", 620, W, H).figureTranslateX).toBeCloseTo(240, 0);
  expect(dragonFramePose("secret", 621, W, H).figureTranslateX).toBeLessThan(
    dragonFramePose("secret", 620, W, H).figureTranslateX,
  );
  // The dragon enters on 620–1520 and lands in the recoil rest pose.
  const rest = dragonFramePose("secret", 1_205, W, H);
  expect(rest.figureTranslateX).toBeCloseTo(-12, 0);
  expect(rest.figureTranslateY).toBeCloseTo(7, 0);
  expect(rest.figureRotate).toBeCloseTo(-9, 0);
  expect(rest.figureScale).toBeCloseTo(1.1, 2);
  const final = dragonFramePose("secret", 1_520, W, H);
  expect(final.figureTranslateX).toBeCloseTo(-7, 0);
  expect(final.figureTranslateY).toBeCloseTo(4, 0);
  expect(final.figureRotate).toBeCloseTo(-5, 0);
  expect(final.figureScale).toBeCloseTo(1.05, 2);
  // The shock mark pops between the recoil and the replica.
  expect(dragonFramePose("secret", 1_100, W, H).shockOpacity).toBe(0);
  expect(dragonFramePose("secret", 1_465, W, H).shockScale).toBeGreaterThan(1.2);
  expect(dragonFramePose("secret", 1_600, W, H).shockScale).toBeCloseTo(1, 2);
  // The replica is the last beat — after the recoil has settled.
  expect(dragonFramePose("secret", 1_500, W, H).speechOpacity).toBe(0);
  expect(dragonFramePose("secret", 1_870, W, H).speechOpacity).toBe(1);
});

test("reduced motion keeps the final pose with everything visible and no exit", () => {
  const reduced = dragonFramePose("secret", 0, W, H, true);
  expect(reduced.figureRotate).toBeCloseTo(-5, 2);
  expect(reduced.figureScale).toBeCloseTo(1.05, 2);
  expect(reduced.markerOpacity).toBe(1);
  expect(reduced.shockOpacity).toBe(1);
  expect(reduced.speechOpacity).toBe(1);
  expect(reduced.overlayOpacity).toBe(1);
  const reducedPeek = dragonFramePose("invite", 0, W, H, true);
  expect(reducedPeek.figureTranslateX).toBe(0);
  expect(reducedPeek.figureTranslateY).toBe(0);
  expect(reducedPeek.speechOpacity).toBe(1);
});

test("the reaction exits after its hold and the sample windows cover only the motion", () => {
  expect(dragonFramePose("invite", 5_300, W, H).overlayOpacity).toBeLessThan(1);
  expect(dragonFramePose("invite", DRAGON_TOTAL_MS, W, H).overlayOpacity).toBe(0);
  // The hold keeps the scene fully on until the exit starts; the exit then
  // fades and drops together.
  const holding = dragonFramePose("invite", 5_199, W, H);
  expect(holding.overlayOpacity).toBe(1);
  expect(holding.exitDropPx).toBe(0);
  const exiting = dragonFramePose("invite", 5_320, W, H);
  expect(exiting.exitDropPx).toBeGreaterThan(0);
  expect(exiting.overlayOpacity).toBeLessThan(1);
  expect(nextDragonSampleMs("invite", 0)).toBe(32);
  expect(nextDragonSampleMs("invite", 719)).toBe(720);
  expect(nextDragonSampleMs("invite", 1_070)).toBe(1_102);
  // The secret waits only for its dark start: from the finding on, every
  // frame is one step after the previous one (an 800 → 1150 jump here froze
  // the dragon mid-entrance for 350 ms).
  expect(nextDragonSampleMs("secret", 149)).toBe(150);
  expect(nextDragonSampleMs("secret", 800)).toBe(832);
  expect(nextDragonSampleMs("secret", 5_199)).toBe(5_231);
  expect(nextDragonSampleMs("invite", DRAGON_TOTAL_MS)).toBeNull();
  // Fewer scene updates than a fixed 32 ms interval: the still holds jump
  // outright (the secret's dark start is one).
  let elapsed = 0;
  let samples = 0;
  for (;;) {
    const next = nextDragonSampleMs("secret", elapsed);
    if (next === null) break;
    expect(next).toBeGreaterThan(elapsed);
    samples++;
    elapsed = next;
  }
  expect(samples).toBeLessThan(Math.floor(DRAGON_TOTAL_MS / 32));
});

// The clock contract behind every smooth reaction: wherever the pose moves,
// the next frame is at most one step away. A window that opens a gap over a
// moving part (the secret's former 800–1150 hole) fails here by itself.
test("every moving moment of every reaction gets its next frame within 32 ms", () => {
  const STEP = 8;
  for (const kind of ["invite", "curious", "cheer", "secret"] as const) {
    for (let elapsed = 0; elapsed + STEP <= DRAGON_TOTAL_MS; elapsed += STEP) {
      const before = dragonFramePose(kind, elapsed, W, H);
      const after = dragonFramePose(kind, elapsed + STEP, W, H);
      const moves = (Object.keys(before) as (keyof typeof before)[]).some((key) => Math.abs(before[key] - after[key]) > 1e-9);
      if (!moves) continue;
      expect(nextDragonSampleMs(kind, elapsed)).toBeLessThanOrEqual(elapsed + 32);
    }
  }
  // The secret does hold still exactly once: before its finding pops.
  expect(nextDragonSampleMs("secret", 0)).toBe(150);
});

test("the secret stage renders follow the frame time: finding first, replica last", async () => {
  // At 1000 ms the finding is in, the dragon is entering, the shock mark and
  // the replica have not started.
  await render(
    <DragonOverlay kind="secret" paws startedAt={1_000} now={2_000} width={W} height={H} reduceMotion={false} speech={dragonStrings("en")} />,
  );
  expect(flatStyle(screen.getByTestId("dragon-marker")).opacity).toBe(1);
  expect(flatStyle(screen.getByTestId("dragon-shock")).opacity).toBe(0);
  expect(flatStyle(screen.getByTestId("dragon-speech")).opacity).toBe(0);
  // The marks are decoration: the replica (the live region) is the only
  // thing the chain announces.
  for (const mark of [screen.getByTestId("dragon-marker"), screen.getByTestId("dragon-shock")]) {
    expect(mark.props.accessibilityElementsHidden).toBe(true);
    expect(mark.props.importantForAccessibility).toBe("no-hide-descendants");
  }
});

// The speech bubble anchors to the figure box (it hugs the head). Bubbles
// left of the figure (curious, secret) anchor by their RIGHT edge, and the
// mockup's widths keep their left edge clear of the 12u screen margin on any
// display width (owner's decision of 2026-11-30 —
// docs/design/brand/decisions.md#dragon-option-a). The anchors themselves are
// what keeps the bubble inside: a wider mockup width or a moved edge must
// fail here — nothing downstream clamps the box.
test("the bubble hugs the figure; left-of-figure bubbles stay inside the screen", async () => {
  await render(
    <DragonOverlay kind="secret" paws startedAt={1_000} now={2_000} width={320} height={640} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const secretSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  // The figure box top on 320×640: bottom 88 + box 246 = 334 — the bubble
  // rides just above it (hugging the head), not at a screen fraction.
  expect(secretSpeech.bottom).toBeCloseTo(334.7 + 0.094 * (0.77 * 320), 0);
  // Right-anchored at the mockup's 227u; the box's left edge is 227u − 210u
  // = 17u, five units clear of the margin.
  const right = secretSpeech.right as number;
  expect(right).toBeGreaterThan(0);
  expect((320 - right) - (secretSpeech.maxWidth as number)).toBeCloseTo((17 / 344) * 320, 1);
  // The bubble keeps the accepted set's fixed light tone (theme-independent,
  // like the menu's medallions).
  expect(secretSpeech.backgroundColor).toBe("#faf7f2");
  // The curious bubble: 198u − 180u = 18u from the left edge.
  await render(
    <DragonOverlay kind="curious" paws startedAt={1_000} now={1_720} width={320} height={640} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const curiousSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  expect((320 - (curiousSpeech.right as number)) - (curiousSpeech.maxWidth as number)).toBeCloseTo((18 / 344) * 320, 1);
  // The invite bubble sits ~16px (figure-relative) above the head's box top
  // (bottom -14 + box 244 = 230 from the screen bottom), left-anchored.
  await render(
    <DragonOverlay kind="invite" paws startedAt={1_000} now={1_720} width={W} height={H} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const inviteSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  expect(inviteSpeech.bottom).toBeCloseTo(230 + 0.066 * (244 / 344 * W), 0);
  expect(inviteSpeech.left).toBeCloseTo(-37 / 344 * W + 0.652 * (244 / 344 * W), 0);
  // The cheer bubble rides the big plan's box the same way: bottom -18 +
  // box 275 = 257 from the screen bottom, left-anchored at the mockup's 43.
  await render(
    <DragonOverlay kind="cheer" paws startedAt={1_000} now={1_720} width={W} height={H} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const cheerSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  expect(cheerSpeech.bottom).toBeCloseTo(257 + (48 / 275) * 275, 0);
  expect(cheerSpeech.left).toBeCloseTo(34.5 + ((43 - 34) / 275) * 275, 0);
});

test("the head-only overlay renders the figure without legs and the solid chin", async () => {
  await render(
    <DragonOverlay kind="invite" paws={false} startedAt={1_000} now={1_720} width={W} height={H} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const figure = screen.getByTestId("dragon-figure");
  expect(svgNodes(figure)).toHaveLength(9);
  expect(svgNodes(figure, "RNSVGEllipse")).toHaveLength(0);
  const chin = svgNodes(figure).find((path) => (path.props as { d: string }).d === CHIN_D);
  expect(chin).toBeTruthy();
});

test("every complete locale renders its own non-empty replica set, unknown falls back to be", () => {
  const be = dragonStrings("be");
  for (const locale of COMPLETE_UI_LOCALES) {
    // The catalogue's own entry — a locale silently answered with another
    // locale's words would pass a non-empty check alone.
    expect(dragonStrings(locale)).toBe(DRAGON_STRINGS[locale]);
    const strings = dragonStrings(locale);
    for (const key of ["invite", "curious", "cheer", "secret", "demoInvite", "demoCurious", "demoCheer", "demoSecret", "demoHeadOnly"] as const) {
      expect(strings[key].trim()).not.toBe("");
    }
  }
  expect(dragonStrings("xx").invite).toBe(be.invite);
  expect(dragonStrings("en").invite).not.toBe(be.invite);
});
