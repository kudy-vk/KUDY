// The dragon-overlay integration (2026-11-29, option A): the anatomy and
// motion contracts of the accepted set, pinned so a revert fails — the ONE
// Svg with the manifest viewBox, the set's layer data verbatim, the source
// SVG's icon-space conversion on the layers drawn in the icon's space, the
// layer order with the legs last,
// the solid chin without paws, the three mouths, the mockup's reaction beats
// and keyframes, the marks' spots, tones and pops, the sampling windows, and
// the bubble's anchors, rise and tail. The over-screen safety (pointerEvents
// none, absolute fill — no layout slot, no taps) and the trigger store
// lifecycle live with the mount (app/dragon-overlay.test.tsx).
// The words render through the generated catalogue with the be fallback.
import { expect, jest, test } from "@jest/globals";
import { createHash } from "node:crypto";
import { render, within } from "@testing-library/react-native";
import { screen } from "expo-router/testing-library";

import splashPaths from "../assets/kudy-splash/dragon-paths.json";
import {
  DRAGON_TOTAL_MS,
  DragonFigure,
  DragonOverlay,
  dragonFigureBox,
  dragonFramePose,
  dragonStrings,
  nextDragonSampleMs,
} from "./dragon-overlay";
import {
  DRAGON_LAYER_ORDER,
  DRAGON_LAYERS,
  DRAGON_MOUTHS,
  type DragonLayerName,
  type DragonMouthName,
  type DragonVectorPath,
} from "./dragon-overlay-paths";
import { DRAGON_STRINGS } from "./dragon-strings.generated";
import { tokens } from "./design-tokens";
import type { DragonReactionKind } from "../contracts/ui-message-types";
import { COMPLETE_UI_LOCALES } from "../contracts/ui-locales";
import { flatStyle, queryAllByType, svgNodes } from "../test/render-helpers";

// The accepted set's chin path, verbatim (option-a-components/chin.svg): ONE
// closed contour, no cutout. Pinned as a literal — a cutout edit in the
// layer data must fail here, which reading the value back from the module
// under test never would.
const CHIN_D = "M170 680 C330 650 620 680 790 690 L806 823 C740 920 625 958 520 954 C385 951 255 852 170 680Z";

// The mockup's beats (body-options.html) on its 344×618 frame box — the
// units the code scales from. (The mockup's own screen is 330×604 inside the
// frame's 7 px border — the owner's accepted departure, DR4 — the module note.)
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
  // rendered pixels are verified on the device frames).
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

// The rest of the set's data, part by part. Every d, fill and stroke of the
// layers and mouths is the verbatim copy of the accepted set's component
// files (option-a-components/*.svg: the attributes of their path and ellipse
// elements in file order); the table holds each part's digest computed from
// those files, never from the module — an edited contour, tone or stroke
// width fails its part here. The chin keeps its readable literal above.
const ACCEPTED_PARTS: Record<DragonLayerName | DragonMouthName, string> = {
  hornNear: "709327e730235c1a",
  hornFar: "cdc76de12f15afab",
  chin: "8734772f5d3108ee",
  face: "aab032e8f9dcd85a",
  eyeWhites: "d9c2fb4e53fe704b",
  pupils: "dcd55218424e1e7c",
  jaw: "79dbc9d80f7de659",
  eyeRim: "64aedbd7f27e9275",
  legLeft: "d72babbb1773f985",
  legRight: "a8473bc0e123f8f1",
  smile: "7451405901b44067",
  open: "8a5d73abb60920b5",
  shock: "361ba62c25f1b701",
};

// sha256 (16 hex) over a part's records as canonical JSON: keys sorted, a
// path's whitespace runs collapsed — the way an SVG parser reads it.
function partDigest(parts: readonly DragonVectorPath[]): string {
  const canonical = JSON.stringify(parts, (key: string, value: unknown) => {
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    }
    return key === "d" && typeof value === "string" ? value.replace(/\s+/g, " ").trim() : value;
  });
  return createHash("sha256").update(canonical).digest("hex").slice(0, 16);
}

test("every layer and mouth is the accepted set's data, verbatim", () => {
  const edited = (Object.entries({ ...DRAGON_LAYERS, ...DRAGON_MOUTHS }) as [DragonLayerName | DragonMouthName, readonly DragonVectorPath[]][])
    .filter(([name, parts]) => partDigest(parts) !== ACCEPTED_PARTS[name])
    .map(([name]) => name);
  expect(edited).toEqual([]);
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

// The mirror flips about the box's own middle: the group's matrix is
// x' = 1024 − x. A bare scale(-1 1) — the translates dropped — mirrors about
// x = 0 and draws the whole figure outside the viewBox, yet still reads as
// "mirrored" to a sign check in the matrix; only the literal tells the two
// apart. Unmirrored, the three transforms fold back into the identity.
const MIRRORED_MATRIX = [-1, 0, 0, 1, 1024, 0];
const PLAIN_MATRIX = [1, 0, 0, 1, 0, 0];

test("the mirror flips the whole figure as one group", async () => {
  const plain = await render(<DragonFigure mouth="smile" paws mirrored={false} />);
  const plainMatrix = screen.getByTestId("dragon-mirror").props.matrix;
  await plain.unmount();
  await render(<DragonFigure mouth="smile" paws mirrored />);
  const mirroredMatrix = screen.getByTestId("dragon-mirror").props.matrix;
  // One flip for the whole head with its paws — the host group carries the
  // mirrored matrix (the host turns the transform into the node's matrix,
  // as the icon conversion's below).
  expect(mirroredMatrix).toEqual(MIRRORED_MATRIX);
  expect(plainMatrix).toEqual(PLAIN_MATRIX);
});

// The accepted icon's source SVG (assets/kudy-splash/dragon-paths.json)
// draws six parts in the icon's own space and converts each of them with
// ONE transform; the accepted set's build copied the conversion next to the
// copied d. The layers drawn straight in the 1024 box — the near horn, the
// chin, the legs — carry none. A dropped flip (scale 0.2 0.2) keeps every d
// intact and only turns the eyes and the jaw upside down, so the conversion
// is pinned as a literal at the data source and read back from the rendered
// nodes (the host turns it into the node's matrix).
const ICON_CONVERSION = "translate(0 1024) scale(0.2 -0.2)";
const ICON_MATRIX = [0.2, 0, 0, -0.2, 0, 1024];
const ICON_SPACE_SOURCES: Record<DragonLayerName, keyof typeof splashPaths | null> = {
  hornFar: "hornFar",
  face: "head",
  eyeWhites: "eyeWhite",
  pupils: "pupils",
  jaw: "jaw",
  eyeRim: "eyeRim",
  hornNear: null,
  chin: null,
  legLeft: null,
  legRight: null,
};

test("the icon-space layers carry the source SVG's conversion; the layers drawn in the box carry none", async () => {
  for (const [layer, source] of Object.entries(ICON_SPACE_SOURCES) as [DragonLayerName, keyof typeof splashPaths | null][]) {
    for (const part of DRAGON_LAYERS[layer]) {
      if (source === null) {
        expect(part.transform).toBeUndefined();
        continue;
      }
      // The literal — and the splash manifest's own transform for the part.
      expect(part.transform).toBe(ICON_CONVERSION);
      expect(part.transform).toBe(splashPaths[source].transform);
    }
  }
  await render(<DragonFigure mouth="smile" paws mirrored={false} />);
  // The rendered nodes in the manifest order: the near horn, the far horn,
  // the chin, the face, the eye whites, the pupils, the jaw, the smile (its
  // manifest slot), the eye rim, then two paths per leg.
  expect(svgNodes(screen.getByTestId("dragon-figure-svg")).map((path) => path.props.matrix ?? null)).toEqual([
    null, ICON_MATRIX, null, ICON_MATRIX, ICON_MATRIX, ICON_MATRIX, ICON_MATRIX, null, ICON_MATRIX, null, null, null, null,
  ]);
});

// The renderer hands each stroked part its stroke. The data carries the
// accepted set's width, cap and tone verbatim (the digest above), and the
// rendered nodes must carry them too: a Path drawn without its stroke, its
// width or its cap keeps that digest green and loses the eye rim, the mouth
// or the toe strokes on the device alone. Read off the rendered nodes the
// way the matrices are — the width, the cap (the host's code for "round" is
// 1) and the stroke's colour payload — in the render order of the smiling
// figure with its paws.
test("the renderer hands every stroked part its stroke: width, cap and tone", async () => {
  await render(<DragonFigure mouth="smile" paws mirrored={false} />);
  const strokeOf = (path: { props: { strokeWidth?: number; strokeLinecap?: number; stroke?: { payload: number } } }) => [
    path.props.strokeWidth ?? null,
    path.props.strokeLinecap ?? null,
    path.props.stroke?.payload ?? null,
  ];
  expect(svgNodes(screen.getByTestId("dragon-figure-svg")).map(strokeOf)).toEqual([
    [null, null, null],       // the near horn
    [null, null, null],       // the far horn
    [null, null, null],       // the chin
    [18, null, 0xff743d25],   // the face: its outline in the head tone
    [null, null, null],       // the eye whites
    [null, null, null],       // the pupils
    [null, null, null],       // the jaw
    [12, 1, 0xff2e150b],      // the smile mouth: the outline, round caps
    [45, null, 0xff2e150b],   // the eye rim: the outline
    [null, null, null],       // the left paw
    [7, 1, 0xff743d25],       // its toe strokes: the head tone, round caps
    [null, null, null],       // the right paw
    [7, 1, 0xff743d25],       // its toe strokes
  ]);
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
  // The motion interpolates with the smoothstep (animation-ease): a quarter
  // into the entrance it has covered smoothstep(0.25) = 0.15625 of the way —
  // a linear ease would already be at 0.25.
  expect(dragonFramePose("invite", 180, W, H).figureTranslateY).toBeCloseTo((220 / 618) * H * (1 - 0.15625), 6);
  // The breathing hold scales past 1 after the peek settles — up to the
  // mockup's 1.015 at the first peak, 750 ms on (the sine around 1 is a
  // departure, see the module note).
  expect(settled.figureScale).toBeGreaterThan(1);
  expect(dragonFramePose("invite", 720 + 750, W, H).figureScale).toBeCloseTo(1.015, 6);
  // … and under 1 at the first trough, 750 ms further on: the sine is centred
  // on 1, where the mockup never drops below it (a departure, the module
  // note).
  expect(dragonFramePose("invite", 720 + 2_250, W, H).figureScale).toBeCloseTo(0.985, 6);
  // The speech arrives with its own beat: hidden before, risen in after.
  expect(dragonFramePose("invite", 700, W, H).speechOpacity).toBe(0);
  expect(dragonFramePose("invite", 1_070, W, H).speechOpacity).toBe(1);
  expect(dragonFramePose("invite", 700, W, H).speechRisePx).toBeGreaterThan(
    dragonFramePose("invite", 1_070, W, H).speechRisePx,
  );
  // The words fade in and rise on the shared smoothstep: a quarter into
  // their rise they are at smoothstep(0.25) = 0.15625 — a linear fade would
  // be at 0.25 — and the bubble still sits 9 × (1 − 0.15625) px below its
  // place.
  const rising = dragonFramePose("invite", 720 + 87.5, W, H);
  expect(rising.speechOpacity).toBeCloseTo(0.15625, 6);
  expect(rising.speechRisePx).toBeCloseTo(9 * (1 - 0.15625), 6);
});

test("curious enters from the right on its own beat", () => {
  const atStart = dragonFramePose("curious", 0, W, H);
  expect(atStart.figureTranslateX).toBeCloseTo(210, 0);
  expect(atStart.figureTranslateY).toBeCloseTo(22, 0);
  expect(dragonFramePose("curious", 720, W, H).figureTranslateX).toBe(0);
  // The words wait for the entrance, like the invite's.
  expect(dragonFramePose("curious", 700, W, H).speechOpacity).toBe(0);
  expect(dragonFramePose("curious", 1_070, W, H).speechOpacity).toBe(1);
});

test("cheer uses the bigger plan from below", () => {
  const pose = dragonFramePose("cheer", 900, W, H);
  expect(pose.figureTranslateX).toBe(0);
  expect(pose.figureScale).toBeGreaterThan(1);
  // The words wait for the entrance here too.
  expect(dragonFramePose("cheer", 700, W, H).speechOpacity).toBe(0);
  expect(dragonFramePose("cheer", 1_070, W, H).speechOpacity).toBe(1);
});

// The mockup's boxes in its 344×618 frame units (body-options.html): invite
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
  // The recoil's first keyframe is the mockup's 40% of its 900 ms: the pose
  // lands on zero exactly at 980 ms, still approaching it one millisecond
  // before and already recoiling one millisecond after.
  expect(dragonFramePose("secret", 980, W, H).figureTranslateX).toBeCloseTo(0, 0);
  expect(dragonFramePose("secret", 980, W, H).figureTranslateY).toBeCloseTo(0, 0);
  expect(dragonFramePose("secret", 979, W, H).figureTranslateX).toBeGreaterThan(0);
  expect(dragonFramePose("secret", 981, W, H).figureTranslateX).toBeLessThan(0);
  // The slide-in runs on the same smoothstep: a quarter of its way (710 ms)
  // the dragon has covered smoothstep(0.25) = 0.15625 of both offsets.
  const sliding = dragonFramePose("secret", 710, W, H);
  expect(sliding.figureTranslateX).toBeCloseTo(240 * (1 - 0.15625), 6);
  expect(sliding.figureTranslateY).toBeCloseTo(-35 * (1 - 0.15625), 6);
  // The recoil's middle segment (40% → 65%) carries the pose to the rest
  // keyframe on that curve: halfway (1070 ms) it is smoothstep(0.4) = 0.352
  // of the way there — rotation, scale and both offsets — and one
  // millisecond before 65% the rotation has arrived.
  const midway = dragonFramePose("secret", 1_070, W, H);
  expect(midway.figureRotate).toBeCloseTo(-9 * 0.352, 6);
  expect(midway.figureScale).toBeCloseTo(1 + 0.1 * 0.352, 6);
  expect(midway.figureTranslateX).toBeCloseTo(-12 * 0.352, 6);
  expect(midway.figureTranslateY).toBeCloseTo(7 * 0.352, 6);
  expect(dragonFramePose("secret", 1_204, W, H).figureRotate).toBeCloseTo(-9, 2);
  // The recoil's last segment (65% → 100%) runs on the same curve, and so
  // does every value it carries: halfway along it (1331 ms) the pose is
  // smoothstep(0.4) = 0.352 of the way from the rest pose to the end pose —
  // a linear segment would be 0.4 of the way there (−7.4°, −10 px).
  const returning = dragonFramePose("secret", 1_331, W, H);
  expect(returning.figureRotate).toBeCloseTo(-7.592, 6);
  expect(returning.figureTranslateX).toBeCloseTo(-10.24, 6);
  // The dragon enters on 620–1520: 65% of the recoil is the rest pose …
  const rest = dragonFramePose("secret", 1_205, W, H);
  expect(rest.figureTranslateX).toBeCloseTo(-12, 0);
  expect(rest.figureTranslateY).toBeCloseTo(7, 0);
  expect(rest.figureRotate).toBeCloseTo(-9, 0);
  expect(rest.figureScale).toBeCloseTo(1.1, 2);
  // … and 100% its end pose.
  const final = dragonFramePose("secret", 1_520, W, H);
  expect(final.figureTranslateX).toBeCloseTo(-7, 0);
  expect(final.figureTranslateY).toBeCloseTo(4, 0);
  expect(final.figureRotate).toBeCloseTo(-5, 0);
  expect(final.figureScale).toBeCloseTo(1.05, 2);
  // The settled secret keeps breathing through the hold: 750 ms on, the
  // breath is at its peak; 1500 ms on, back where it started.
  const settledScale = dragonFramePose("secret", 1_520, W, H).figureScale;
  expect(dragonFramePose("secret", 2_270, W, H).figureScale).toBeGreaterThan(settledScale);
  expect(dragonFramePose("secret", 3_020, W, H).figureScale).toBeCloseTo(settledScale, 10);
  // … at the mockup's amplitude: the first peak is the end pose's scale
  // times 1.015.
  expect(dragonFramePose("secret", 2_270, W, H).figureScale).toBeCloseTo(1.05 * 1.015, 6);
  // … and under the pose at its trough, a period's half further on.
  expect(dragonFramePose("secret", 3_770, W, H).figureScale).toBeCloseTo(1.05 * 0.985, 6);
  // The shock mark pops between the recoil and the replica.
  expect(dragonFramePose("secret", 1_100, W, H).shockOpacity).toBe(0);
  expect(dragonFramePose("secret", 1_465, W, H).shockScale).toBeGreaterThan(1.2);
  expect(dragonFramePose("secret", 1_600, W, H).shockScale).toBeCloseTo(1, 2);
  // Both pops peak at the keyframe's 70% — scale 1.25 exactly there — and
  // settle from it: at 85% each is halfway back (1.125).
  expect(dragonFramePose("secret", 150 + 0.7 * 650, W, H).markerScale).toBeCloseTo(1.25, 6);
  expect(dragonFramePose("secret", 1_150 + 0.7 * 450, W, H).shockScale).toBeCloseTo(1.25, 6);
  expect(dragonFramePose("secret", 150 + 0.85 * 650, W, H).markerScale).toBeCloseTo(1.125, 6);
  expect(dragonFramePose("secret", 1_150 + 0.85 * 450, W, H).shockScale).toBeCloseTo(1.125, 6);
  // … and on the shared smoothstep inside their segments: a quarter into
  // the pop (263.75 ms for the finding, 1498.75 ms for the shock) the scale
  // has covered smoothstep(0.25) = 0.15625 of its way — a linear pop would
  // be at 0.4625 and 1.1875.
  expect(dragonFramePose("secret", 263.75, W, H).markerScale).toBeCloseTo(0.3640625, 8);
  expect(dragonFramePose("secret", 1_498.75, W, H).shockScale).toBeCloseTo(1.2109375, 8);
  // The opacity of each mark fades in on the same smoothstep over the pop's
  // first 70%: a quarter of the way (263.75 ms for the finding, 1228.75 ms
  // for the shock) it reads 0.15625 — a linear fade would be at 0.25.
  expect(dragonFramePose("secret", 263.75, W, H).markerOpacity).toBeCloseTo(0.15625, 8);
  expect(dragonFramePose("secret", 1_228.75, W, H).shockOpacity).toBeCloseTo(0.15625, 8);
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
  // No breathing either: the final pose is the same at any moment of the
  // reaction — for the secret and for the peeks.
  expect(dragonFramePose("secret", 2_270, W, H, true)).toEqual(reduced);
  expect(dragonFramePose("invite", 900, W, H, true)).toEqual(reducedPeek);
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
  // … on the same smoothstep: a quarter into the exit the layer has faded
  // and dropped by smoothstep(0.25) = 0.15625 of the way.
  const exitingEarly = dragonFramePose("invite", 5_200 + 60, W, H);
  expect(exitingEarly.overlayOpacity).toBeCloseTo(1 - 0.15625, 6);
  expect(exitingEarly.exitDropPx).toBeCloseTo(0.12 * H * 0.15625, 6);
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

// The marks keep their places and the accepted set's fixed light tones —
// theme-independent like the menu's medallions: the finding's paper disc
// with its rim and glow ring, the ink of both marks, the shock's paper. The
// shock mark sits on its mockup spot on the 344×618 phone (.shock-mark: 13 px
// off the right edge, 350 px up the screen, in the code's units). The finding
// keeps the mockup's 19 % of the width (.secret-marker) and sits at 58 % of
// the SCREEN height — the mockup counts its 58 % inside the menu scene,
// under the status bar, which puts the disc 23 px higher (the owner's accepted
// departure, DR4 — the module note).
test("the marks keep their places and the accepted set's tones", async () => {
  await render(
    <DragonOverlay kind="secret" paws startedAt={1_000} now={2_000} width={W} height={H} reduceMotion={false} speech={dragonStrings("en")} />,
  );
  const marker = screen.getByTestId("dragon-marker");
  const shock = screen.getByTestId("dragon-shock");
  const markerStyle = flatStyle(marker);
  expect(markerStyle.left).toBeCloseTo(0.19 * W, 10);
  expect(markerStyle.top).toBeCloseTo(0.58 * H, 10);
  expect(markerStyle.width).toBeCloseTo(48, 10);
  // The glyph sits centred in its disc (the mockup's place-items: center).
  expect(markerStyle.alignItems).toBe("center");
  expect(markerStyle.justifyContent).toBe("center");
  const shockStyle = flatStyle(shock);
  expect(shockStyle.right).toBeCloseTo(13, 10);
  expect(shockStyle.bottom).toBeCloseTo(350, 10);
  expect(markerStyle.backgroundColor).toBe("#fff3c8");
  expect(markerStyle.borderColor).toBe("#bd852c");
  // The rim on the disc itself, the glow on the ring inside it.
  const rims = queryAllByType(marker, "View").map((node) => flatStyle(node).borderColor).filter((tone) => tone !== undefined);
  expect([...rims].sort()).toEqual(["#bd852c", "#eec66b"]);
  const findingGlyph = within(marker).getByText("✦");
  const shockGlyph = within(shock).getByText("?!");
  expect(flatStyle(findingGlyph).color).toBe("#8c5b16");
  expect(flatStyle(shockGlyph).color).toBe("#8c5b16");
  expect(shockStyle.backgroundColor).toBe("#faf7f2");
  // The mock's shadow ink of both boxes (its box-shadow): the one token
  // dragonTones.artShadow, at the mockup's own share of it. Blur and offset
  // are half the mockup's — the owner's accepted departure (DR4; the module note).
  expect(shockStyle.shadowColor).toBe("#332417");
  expect(shockStyle.shadowOpacity).toBe(0.25);
  expect(shockStyle.shadowRadius).toBe(4);
  expect(shockStyle.shadowOffset).toEqual({ width: 0, height: 1 });
  const speechStyle = flatStyle(screen.getByTestId("dragon-speech"));
  expect(speechStyle.shadowColor).toBe("#332417");
  expect(speechStyle.shadowOpacity).toBe(0.17);
  expect(speechStyle.shadowRadius).toBe(7);
  expect(speechStyle.shadowOffset).toEqual({ width: 0, height: 2 });
  // Android reads neither the blur nor the offset: there both shadows are
  // the contour elevation casts in that tone (the module note's Shadows).
  expect(shockStyle.elevation).toBe(2);
  expect(speechStyle.elevation).toBe(3);
  // The glyphs are user-facing Text: they scale no further than the canon's
  // big-text factor (G06.05 — ScaledText, never the raw Text) …
  for (const glyph of [findingGlyph, shockGlyph]) {
    expect(glyph.props.maxFontSizeMultiplier).toBe(tokens.fontBigTextFactor);
    // … and the marks are not the dragon's voice: neither glyph carries the
    // Caveat family (the font canon — Caveat only for dragon speech) — nor
    // any other: the platform's system font draws both. For «?!» that is a
    // departure (the mockup sets Golos 700 on a 1-high line); for «✦» it is
    // what the mockup shows too, its Golos file having no such glyph.
    expect(flatStyle(glyph).fontFamily).toBeUndefined();
  }
  expect(flatStyle(shockGlyph).lineHeight).toBeUndefined();
});

// Every box of the overlay is placed absolutely inside the tap-transparent
// root, the way the mockup places .dragon, .speech, its ::after tail,
// .secret-marker and .shock-mark: their places are offsets from the root's
// edges, and an in-flow box keeps the offsets in its style yet renders from
// the flow — the figure from the root's top-left corner.
test("every overlay box is placed absolutely inside the root", async () => {
  await render(
    <DragonOverlay kind="secret" paws startedAt={1_000} now={2_000} width={W} height={H} reduceMotion={false} speech={dragonStrings("en")} />,
  );
  const marker = screen.getByTestId("dragon-marker");
  const speech = screen.getByTestId("dragon-speech");
  const innerViews = queryAllByType(marker, "View").filter((node) => node !== marker);
  expect(innerViews).toHaveLength(1);
  const boxes: readonly (readonly [string, { props: { style?: unknown } }])[] = [
    ["figure", screen.getByTestId("dragon-figure")],
    ["finding", marker],
    ["glow ring", innerViews[0]],
    ["shock", screen.getByTestId("dragon-shock")],
    ["bubble", speech],
    ["tail", svgNodes(speech, "RNSVGSvgView")[0]],
  ];
  for (const [name, box] of boxes) {
    expect([name, flatStyle(box).position]).toEqual([name, "absolute"]);
  }
});

// Each mark pops the mockup's way (pop-mark: 0 → 1.25 at 70% → 1, the
// opacity easing in over the same 70%): the rendered opacity and scale are
// the model's before, inside and after both pops. Inside a pop the model
// sits at neither end, so a mark painted at a constant opacity or scale
// fails here.
test("the marks' rendered opacity and scale follow the model through their pops", async () => {
  const modelAt = (elapsed: number) => dragonFramePose("secret", elapsed, W, H);
  for (const elapsed of [100, 500, 1_000, 1_300, 1_465, 1_600]) {
    await render(
      <DragonOverlay kind="secret" paws startedAt={1_000} now={1_000 + elapsed} width={W} height={H} reduceMotion={false} speech={dragonStrings("en")} />,
    );
    const pose = modelAt(elapsed);
    const marker = flatStyle(screen.getByTestId("dragon-marker"));
    expect(marker.opacity).toBeCloseTo(pose.markerOpacity, 10);
    expect(marker.transform).toEqual([{ scale: pose.markerScale }]);
    // The shock keeps its tilt (the mockup's rotate(14deg)) under the pop.
    const shock = flatStyle(screen.getByTestId("dragon-shock"));
    expect(shock.opacity).toBeCloseTo(pose.shockOpacity, 10);
    expect(shock.transform).toEqual([{ scale: pose.shockScale }, { rotate: "14deg" }]);
  }
  // The pins the comparison stands on: mid-pop, each mark is at neither end
  // (the finding pops 150–800 ms, the shock 1150–1600 ms).
  const midFinding = modelAt(500);
  expect(midFinding.markerOpacity).toBeGreaterThan(0);
  expect(midFinding.markerOpacity).toBeLessThan(1);
  expect(midFinding.markerScale).toBeGreaterThan(0.2);
  expect(midFinding.markerScale).toBeLessThan(1.25);
  const midShock = modelAt(1_300);
  expect(midShock.shockOpacity).toBeGreaterThan(0);
  expect(midShock.shockOpacity).toBeLessThan(1);
  expect(midShock.shockScale).toBeGreaterThan(0.2);
  expect(midShock.shockScale).toBeLessThan(1.25);
  // The pop's own marks (the mockup's keyframes): on 70% of it the opacity
  // is complete and the scale at its overshoot — half-way through, the
  // opacity is not.
  const halfFinding = modelAt(475);
  expect(halfFinding.markerOpacity).toBeGreaterThan(0);
  expect(halfFinding.markerOpacity).toBeLessThan(1);
  const overshoot = modelAt(605);
  expect(overshoot.markerOpacity).toBe(1);
  expect(overshoot.markerScale).toBeCloseTo(1.25, 6);
});

// The replica rises into its place (the mockup's `say`: 9u up while it
// fades in) and the bubble keeps its tail — the mockup's ::after triangle
// of the bubble's own tone under the left edge. A width other than the
// mockup's: the rise and the tail are in figure units (× u).
test("the bubble rises into its place and carries its tail under the left edge", async () => {
  const width = 320;
  const height = 640;
  const u = width / 344;
  const speechParts = () => {
    const speech = screen.getByTestId("dragon-speech");
    const [tail] = svgNodes(speech, "RNSVGSvgView");
    return { speech, tail, triangle: svgNodes(tail)[0] };
  };
  await render(
    <DragonOverlay kind="invite" paws startedAt={1_000} now={1_800} width={width} height={height} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  // Mid-rise (80 ms into the 350 ms): the bubble sits below its place by
  // the model's rise …
  const rising = dragonFramePose("invite", 800, width, height);
  expect(rising.speechRisePx).toBeGreaterThan(0);
  expect(flatStyle(speechParts().speech).transform).toEqual([{ translateY: rising.speechRisePx * u }]);
  // … and rests on zero once the words are in.
  await render(
    <DragonOverlay kind="invite" paws startedAt={1_000} now={2_500} width={width} height={height} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const { speech, tail, triangle } = speechParts();
  expect(flatStyle(speech).transform).toEqual([{ translateY: 0 }]);
  // The tail: the one small Svg inside the bubble — the implementation's
  // triangle (10 wide, 9 tall; the mockup's ::after is 20×10 px at 9 px —
  // the owner's accepted departure, DR4 — see the module note) in the bubble's tone,
  // 25u along the left edge and 8u below the bubble (one unit overlaps it,
  // so no seam shows). The jest host hands a colour to a node as its ARGB
  // payload.
  expect(svgNodes(speech, "RNSVGSvgView")).toHaveLength(1);
  expect(svgNodes(tail)).toHaveLength(1);
  expect(triangle.props.d).toBe("M0 0 L10 0 L2 9 Z");
  expect(triangle.props.fill).toEqual({ type: 0, payload: 0xfffaf7f2 });
  expect(tail.props.width).toBeCloseTo(10 * u, 10);
  expect(tail.props.height).toBeCloseTo(9 * u, 10);
  // The triangle is drawn in the tail's own 10×9 box: the viewBox maps it
  // onto that box whatever the units make of it — without the viewBox the
  // path stays 10×9 px inside a box that grows with u. (The jest host
  // flattens viewBox into its four components.)
  expect([tail.props.minX, tail.props.minY, tail.props.vbWidth, tail.props.vbHeight]).toEqual([0, 0, 10, 9]);
  const tailStyle = flatStyle(tail);
  expect(tailStyle.position).toBe("absolute");
  expect(tailStyle.left).toBeCloseTo(25 * u, 10);
  expect(tailStyle.bottom).toBeCloseTo(-8 * u, 10);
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
  // … and rides just above the curious head like the other bubbles (the
  // mockup: bubble bottom 365 over the box top 96 + 244).
  const curiousBox = (244 / 344) * 320;
  expect(curiousSpeech.bottom).toBeCloseTo((96 / 618) * 640 + curiousBox + (25 / 244) * curiousBox, 6);
  // The invite bubble sits ~16px (figure-relative) above the head's box top
  // (bottom -14 + box 244 = 230 from the screen bottom), left-anchored.
  await render(
    <DragonOverlay kind="invite" paws startedAt={1_000} now={1_720} width={W} height={H} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const inviteSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  expect(inviteSpeech.bottom).toBeCloseTo(230 + 0.066 * (244 / 344 * W), 0);
  expect(inviteSpeech.left).toBeCloseTo(-37 / 344 * W + 0.652 * (244 / 344 * W), 0);
  // Both left-anchored bubbles cap at the mockup's .speech width — 180 on
  // its frame box — like the curious one above; a wider cap would let the
  // words run over the figure.
  expect(inviteSpeech.maxWidth).toBeCloseTo((180 / 344) * W, 6);
  // The cheer bubble rides the big plan's box the same way: bottom -18 +
  // box 275 = 257 from the screen bottom, left-anchored at the mockup's 43.
  await render(
    <DragonOverlay kind="cheer" paws startedAt={1_000} now={1_720} width={W} height={H} reduceMotion={false} speech={dragonStrings("be")} />,
  );
  const cheerSpeech = flatStyle(screen.getByTestId("dragon-speech"));
  expect(cheerSpeech.bottom).toBeCloseTo(257 + (48 / 275) * 275, 0);
  expect(cheerSpeech.left).toBeCloseTo(34.5 + ((43 - 34) / 275) * 275, 0);
  expect(cheerSpeech.maxWidth).toBeCloseTo((180 / 344) * W, 6);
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

// The figure boxes' bottom marks are the mockup's for every scene (−14, 96,
// −18 and 85 of its 618): the bubbles anchor to the box top, so a moved mark
// moves the whole scene. The rendered box also carries the model's left edge
// and width, and is square — the mockup's .dragon keeps its image's own 1:1
// ratio. The root fills the host on all four edges — the marks' places count
// from them.
test("every scene's figure box keeps the mockup's bottom mark; the root fills the host", async () => {
  const marks: readonly (readonly [DragonReactionKind, number])[] = [["invite", -14], ["curious", 96], ["cheer", -18], ["secret", 85]];
  for (const [kind, bottom] of marks) {
    await render(
      <DragonOverlay kind={kind} paws startedAt={1_000} now={2_000} width={320} height={640} reduceMotion={false} speech={dragonStrings("en")} />,
    );
    // The box the placement promises is the box the screen gets.
    const box = dragonFigureBox(kind, 320);
    const figure = flatStyle(screen.getByTestId("dragon-figure"));
    expect(figure.bottom).toBeCloseTo((bottom / 618) * 640, 6);
    expect([figure.left, figure.width, figure.height]).toEqual([box.left, box.width, box.width]);
  }
  const root = flatStyle(screen.getByTestId("dragon-overlay"));
  expect([root.position, root.top, root.left, root.right, root.bottom]).toEqual(["absolute", 0, 0, 0, 0]);
});

// Each scene speaks its own replica; the words live outside the SVG, and the
// mirrored scene never mirrors them (the bubble's transform is the rise
// alone).
test("every scene renders its own replica, outside the SVG and never mirrored", async () => {
  const words = dragonStrings("en");
  for (const kind of ["invite", "curious", "cheer", "secret"] as const) {
    await render(
      <DragonOverlay kind={kind} paws startedAt={1_000} now={4_000} width={W} height={H} reduceMotion={false} speech={words} />,
    );
    const speech = screen.getByTestId("dragon-speech");
    expect(within(speech).getByText(words[kind])).toBeTruthy();
    expect(svgNodes(screen.getByTestId("dragon-figure-svg"), "Text")).toHaveLength(0);
    expect(flatStyle(speech).transform).toEqual([{ translateY: 0 }]);
  }
});

// The bubble's and the marks' own boxes are the mockup's (.speech,
// .secret-marker and .shock-mark on its 344×618 phone), in figure units.
test("the bubble and the marks keep the mockup's box metrics", async () => {
  const width = 320;
  const u = width / 344;
  await render(
    <DragonOverlay kind="secret" paws startedAt={1_000} now={2_000} width={width} height={640} reduceMotion={false} speech={dragonStrings("en")} />,
  );
  // .speech: radius 15, padding 9 × 12, the words 23 px. The mockup's line
  // is 1.15 — 26.45 px; the code's is 26u (the owner's accepted departure,
  // DR4 — the module note).
  const speech = flatStyle(screen.getByTestId("dragon-speech"));
  expect(speech.borderRadius).toBeCloseTo(15 * u, 6);
  expect(speech.paddingVertical).toBeCloseTo(9 * u, 6);
  expect(speech.paddingHorizontal).toBeCloseTo(12 * u, 6);
  const words = flatStyle(within(screen.getByTestId("dragon-speech")).getByText(dragonStrings("en").secret));
  expect(words.fontSize).toBeCloseTo(23 * u, 6);
  expect(words.lineHeight).toBeCloseTo(26 * u, 6);
  // .secret-marker: a 48 px disc with a 2 px rim and a 29 px glyph. The glow
  // is the implementation's — a 10u band inside the disc where the mockup's
  // box-shadow ring spreads 10 px outside it (the owner's accepted departure,
  // DR4 — see the module note).
  const marker = screen.getByTestId("dragon-marker");
  const markerStyle = flatStyle(marker);
  expect(markerStyle.width).toBeCloseTo(48 * u, 6);
  expect(markerStyle.height).toBeCloseTo(48 * u, 6);
  expect(markerStyle.borderWidth).toBeCloseTo(2 * u, 6);
  expect(markerStyle.borderRadius).toBeCloseTo(24 * u, 6);
  const findingGlyph = flatStyle(within(marker).getByText("✦"));
  expect(findingGlyph.fontSize).toBeCloseTo(29 * u, 6);
  // The glyph's weight is the implementation's — 600 where the mockup's is
  // normal (the owner's accepted departure, DR4; the module note).
  expect(findingGlyph.fontWeight).toBe("600");
  // The band spans the disc edge to edge, inside it.
  const glow = queryAllByType(marker, "View").map(flatStyle).find((style) => style.opacity === 0.35);
  expect(glow?.width).toBeCloseTo(48 * u, 6);
  expect(glow?.height).toBeCloseTo(48 * u, 6);
  expect(glow?.borderWidth).toBeCloseTo(10 * u, 6);
  expect(glow?.borderRadius).toBeCloseTo(24 * u, 6);
  // .shock-mark: radius 12, padding 3 × 7, a 34 px bold glyph.
  const shock = screen.getByTestId("dragon-shock");
  const shockStyle = flatStyle(shock);
  expect(shockStyle.borderRadius).toBeCloseTo(12 * u, 6);
  expect(shockStyle.paddingVertical).toBeCloseTo(3 * u, 6);
  expect(shockStyle.paddingHorizontal).toBeCloseTo(7 * u, 6);
  const shockGlyph = flatStyle(within(shock).getByText("?!"));
  expect(shockGlyph.fontSize).toBeCloseTo(34 * u, 6);
  expect(shockGlyph.fontWeight).toBe("700");
  // The figure has no shadow of its own — the mockup's .dragon carries
  // drop-shadow(0 7px 6px #321b1338) (the owner's accepted departure, DR4 —
  // the module note).
  expect(flatStyle(screen.getByTestId("dragon-figure")).shadowColor).toBeUndefined();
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
