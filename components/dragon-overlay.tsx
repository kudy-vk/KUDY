// The dragon-overlay integration (2026-11-29/30) — the option-A head+paws
// figure (owner's decision DR1 — docs/design/brand/decisions.md#dragon-option-a)
// playing its four reactions over an existing screen (accepted set:
// local-design/dragon-overlay-2026-11-29/option-a-components/; accepted
// motion: ../body-options.html). Anatomy rules of that set, pinned by tests:
// ONE Svg with the manifest's common viewBox (0 0 1024 1024); ONE outer
// container moves the whole figure so head, mouth and paws never drift apart;
// the mouth switches between the three prepared expressions; the legs render
// last and can both be skipped — the chin layer stays solid without them.
// Two legs, no arms, no wings in this close-up (the README's anatomy note).
//
// The reactions are the mockup's four scenes: invite (peeks from below, the
// smile mouth), curious (peeks from the right, mirrored, the open mouth),
// cheer (peeks from below, big plan, the open mouth) and secret (enters from
// the right, recoils and is shocked, the shock mouth) — the secret one
// starting after the menu pieces are assembled: finding → dragon → recoil
// and shock → replica, at the mockup's relative beats (finding 0.15 s, dragon
// 0.62 s, shock 1.15 s, replica 1.52 s). The words render as a separate
// speech bubble in the dragon voice (Caveat, font.family-dragon), localized
// through the generated catalogue — the SVG carries no text, and a mirrored
// figure never mirrors it.
//
// Motion follows the animated-splash idiom: phase-aware sampling windows
// (nextDragonSampleMs) drive a state update only while something moves — no
// Reanimated animation and no periodic whole-scene renderer (reduced motion is
// only read from Reanimated's hook). Reduced motion keeps the final pose and
// the replica without the fly-through (the README's note).
// The whole layer is pointerEvents="none": it never shifts the host screen
// and never intercepts its taps.
//
// Where the code departs from the accepted motion (body-options.html) —
// every departure below is the owner's accepted decision of 2026-12-18
// (decisions.md, DR4; review #622):
// - Curves: every segment steps with the shared smoothstep. The mockup runs
//   cubic-bezier(.2,1.3,.4,1) with an overshoot on the entrances and the
//   recoil, the default ease on the replica's rise and the marks' pop, and
//   ease-in-out on the breath.
// - Breath: a ±1.5 % sine that dips below 1 and also plays in the secret
//   scene, where the mockup breathes 1 → 1.015 → 1 in the three entrance
//   scenes only.
// - Figure shadow: none, where the mockup's .dragon carries
//   drop-shadow(0 7px 6px #321b1338).
// - Units: everything scales from the mockup's 344×618 frame box (u = the
//   screen width / 344). The mockup's own screen is 330×604 inside its 7 px
//   frame, and there the two right-side scene boxes sit 131 and 114 px from
//   the left edge — 145u and 128u here — while every height comes out 2.3 %
//   shorter (the «?!» mark's 350 px is 342 there).
// - Bubble: the tail is a 10×9u triangle, its apex 2u in from the left edge,
//   at 25u/8u where the mockup's ::after is a 20×10 px one, apex centred, at
//   9 px; the words' line is 26u where the mockup's 1.15 is 26.45 px.
// - Finding: its glow is a 10u band inside the disc, where the mockup's
//   box-shadow is a ring spreading 10 px outside it plus a soft halo
//   (0 0 24px 9px); the ✦ glyph is weight 600, the mockup's is normal.
// - Shadows: the bubble's and the «?!» box shadows carry half the mockup's
//   blur and offset. On Android — the platform of the device evidence —
//   they are instead a contour cast by elevation 3 and 2 in the artShadow
//   tone: Android reads neither the blur nor the offset.
// - Finding's height: 58 % of the screen. The mockup counts that 58 % inside
//   its menu scene — under the 32 px status bar, over the 63 px nav, 509 px
//   tall — which puts the disc 23 px higher, 327 px from the screen top.
// - «?!» typeface: none is named, so the platform's system font draws it on
//   the font's own line; the mockup sets Golos 700 on a 1-high line. (The ✦
//   glyph is a system one in the mockup too: its Golos file has no ✦.)
// The scene boxes, the bubble anchors and the beats carry the mockup's own
// pixel values, in those units.
// Every box of the layer is placed absolutely inside the root, the way the
// mockup places .dragon, .speech, its ::after tail, .secret-marker and
// .shock-mark: their places are offsets from the root's edges. The figure
// box is square — the mockup's .dragon takes its height from its image's own
// 1:1 ratio — and the rendered box is the model's: its left edge, width and
// bottom. The finding's ✦ is centred in its disc (the mockup's place-items:
// center).
import { Fragment, memo, useEffect, useState, useSyncExternalStore } from "react";
import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Ellipse, G, Path } from "react-native-svg";
import { useReducedMotion } from "react-native-reanimated";

import { isCompleteUiLocale } from "../contracts/ui-locales.ts";
import type { DragonReactionKind, DragonStrings } from "../contracts/ui-message-types.ts";
import { ease, segment } from "./animation-ease";
import { DRAGON_LAYERS, DRAGON_MOUTHS, DRAGON_LAYER_ORDER, DRAGON_MOUTH_AFTER, type DragonLayerName, type DragonMouthName, type DragonVectorPath } from "./dragon-overlay-paths";
import { DRAGON_STRINGS } from "./dragon-strings.generated";
import { dragonTones, tokens } from "./design-tokens";
import { ScaledText } from "./scaled-text";

// The words are the generated projection of the canonical records plus the
// reviewed translations (the G21.25 idiom); a locale outside the complete set
// falls back to Belarusian, the app's first preference (the runMapStrings
// idiom). The contract's own guard narrows the lookup — the catalogue's keys
// are the complete locales, so no locale list is restated here to drift.
export function dragonStrings(locale: string): DragonStrings {
  return isCompleteUiLocale(locale) ? DRAGON_STRINGS[locale] : DRAGON_STRINGS.be;
}

// ---- The accepted motion rhythm (mockup beats, ms from the trigger). ----
const ENTRANCE_MS = 720;
const SPEECH_MS = 350;
const RECOIL_DELAY_MS = 620;
const RECOIL_MS = 900;
const MARKER_AT_MS = 150;
const MARKER_MS = 650;
const SHOCK_AT_MS = 1_150;
const SHOCK_MS = 450;
const SECRET_SPEECH_AT_MS = 1_520;
const EXIT_AT_MS = 5_200;
const EXIT_MS = 240;
export const DRAGON_TOTAL_MS = EXIT_AT_MS + EXIT_MS;

const breatheScale = (elapsed: number, startedAt: number): number =>
  1 + 0.015 * Math.sin(((elapsed - startedAt) * 2 * Math.PI) / 3_000);

// A pop-in keyframe pair (the mockup's pop-mark: 0 → 1.25 at 70% → 1).
function popScale(time: number, start: number, duration: number): number {
  const t = (time - start) / duration;
  if (t <= 0) return 0.2;
  if (t < 0.7) return segment(time, start, start + duration * 0.7, 0.2, 1.25);
  return segment(time, start + duration * 0.7, start + duration, 1.25, 1);
}

function popOpacity(time: number, start: number, duration: number): number {
  return Math.max(0, Math.min(1, ease((time - start) / (duration * 0.7))));
}

// ---- Scene geometry — the mockup's values over its 344×618 frame box. ----
interface FigureAnchor {
  readonly widthFraction: number;
  // The box's left edge over the screen width; null centers the box.
  readonly leftFraction: number | null;
  readonly bottomFraction: number;
  readonly mirror: boolean;
  readonly mouth: DragonMouthName;
  readonly entrance: "peek-up" | "peek-right" | "recoil";
}

// The two right-side scenes are placed by the mockup as `right: -45px` and
// `right: -49px`: the box's RIGHT edge lies 45 and 49 px beyond the screen
// edge, which puts the left edges at 145 (344 + 45 − 244) and 128
// (344 + 49 − 265) in the code's units. The mockup's own screen is narrower
// than its frame — 330 px inside the 7 px border — and there the same boxes
// sit at 131 and 114: the code counts from the frame box (the owner's
// accepted departure, DR4 — the module note). The dragon is cut by the
// right edge and starts its entrance fully off-screen.
const FIGURE_ANCHORS: Record<DragonReactionKind, FigureAnchor> = {
  invite: { widthFraction: 244 / 344, leftFraction: -37 / 344, bottomFraction: -14 / 618, mirror: false, mouth: "smile", entrance: "peek-up" },
  curious: { widthFraction: 244 / 344, leftFraction: 145 / 344, bottomFraction: 96 / 618, mirror: true, mouth: "open", entrance: "peek-right" },
  cheer: { widthFraction: 275 / 344, leftFraction: null, bottomFraction: -18 / 618, mirror: false, mouth: "open", entrance: "peek-up" },
  secret: { widthFraction: 265 / 344, leftFraction: 128 / 344, bottomFraction: 85 / 618, mirror: false, mouth: "shock", entrance: "recoil" },
};

// The figure box in screen px — the mockup's box scaled by the screen width.
export function dragonFigureBox(kind: DragonReactionKind, width: number): { readonly left: number; readonly width: number } {
  const boxWidth = FIGURE_ANCHORS[kind].widthFraction * width;
  const leftFraction = FIGURE_ANCHORS[kind].leftFraction;
  return { left: leftFraction === null ? (width - boxWidth) / 2 : leftFraction * width, width: boxWidth };
}

interface SpeechAnchor {
  // The bubble is anchored TO THE FIGURE BOX, not to screen fractions: the
  // mockup places each bubble just above the head's box top. Bubbles left of
  // the figure (curious, secret) anchor by their RIGHT edge (rightOfFigure —
  // the mockup's bubble right over the figure box) so the wrapping text can
  // never cross the left screen margin; bubbles right of the figure anchor by
  // left (leftOfFigure). The figure-relative anchor is the owner's decision of
  // 2026-11-30 — docs/design/brand/decisions.md#dragon-option-a.
  readonly leftOfFigure: number | null;
  readonly rightOfFigure: number | null;
  readonly aboveFigure: number;
  readonly maxWidthFraction: number;
  readonly atMs: number;
}

const SPEECH_ANCHORS: Record<DragonReactionKind, SpeechAnchor> = {
  // Distances derived from the accepted mockup's frame box (344×618): invite
  // bubble left 122 / bottom 246 over the figure box (-37, 244); curious
  // bubble right 198 / bottom 365 over the box (145, 244); cheer left 43 /
  // bottom 305; secret bubble right 227 / bottom 375 over the box (128, 265).
  invite: { leftOfFigure: (122 - -37) / 244, rightOfFigure: null, aboveFigure: 16 / 244, maxWidthFraction: 180 / 344, atMs: ENTRANCE_MS },
  curious: { leftOfFigure: null, rightOfFigure: (198 - 145) / 244, aboveFigure: 25 / 244, maxWidthFraction: 180 / 344, atMs: ENTRANCE_MS },
  cheer: { leftOfFigure: (43 - 34) / 275, rightOfFigure: null, aboveFigure: 48 / 275, maxWidthFraction: 180 / 344, atMs: ENTRANCE_MS },
  secret: { leftOfFigure: null, rightOfFigure: (227 - 128) / 265, aboveFigure: 25 / 265, maxWidthFraction: 210 / 344, atMs: SECRET_SPEECH_AT_MS },
};

// The mockup's entrance offsets (peek-up -55px/220px, peek-right 210px/22px,
// secret slide-in 240px/-35px) as screen fractions.
const PEEK_UP_FROM = { x: -55 / 344, y: 220 / 618 };
const PEEK_RIGHT_FROM = { x: 210 / 344, y: 22 / 618 };
const RECOIL_FROM = { x: 240 / 344, y: -35 / 618 };
// The recoil keyframes of the mockup's secret-recoil (40% → 65% → 100%).
const RECOIL_REST = { x: -12 / 344, y: 7 / 618, rotate: -9, scale: 1.1 };
const RECOIL_END = { x: -7 / 344, y: 4 / 618, rotate: -5, scale: 1.05 };

export interface DragonFramePose {
  readonly figureTranslateX: number;
  readonly figureTranslateY: number;
  readonly figureRotate: number;
  readonly figureScale: number;
  readonly markerOpacity: number;
  readonly markerScale: number;
  readonly shockOpacity: number;
  readonly shockScale: number;
  readonly speechOpacity: number;
  readonly speechRisePx: number;
  readonly overlayOpacity: number;
  readonly exitDropPx: number;
}

const FULLY_VISIBLE: DragonFramePose = {
  figureTranslateX: 0, figureTranslateY: 0, figureRotate: 0, figureScale: 1,
  markerOpacity: 1, markerScale: 1, shockOpacity: 1, shockScale: 1,
  speechOpacity: 1, speechRisePx: 0, overlayOpacity: 1, exitDropPx: 0,
};

// The whole frame from one elapsed value: the pure, testable model of the
// accepted beats. `reduced` answers the final pose directly (no fly-through,
// no breathing), per the README's reduced-motion note.
export function dragonFramePose(
  kind: DragonReactionKind,
  elapsedMs: number,
  width: number,
  height: number,
  reduced: boolean = false,
): DragonFramePose {
  if (reduced) {
    // Reduced motion keeps the final pose without the fly-through: the
    // recoil end pose for the secret (the mockup's resting frame), the
    // settled pose for the peeks — and everything visible.
    if (kind === "secret") {
      return {
        ...FULLY_VISIBLE,
        figureTranslateX: RECOIL_END.x * width,
        figureTranslateY: RECOIL_END.y * height,
        figureRotate: RECOIL_END.rotate,
        figureScale: RECOIL_END.scale,
      };
    }
    return FULLY_VISIBLE;
  }
  if (elapsedMs >= DRAGON_TOTAL_MS) {
    // The exit finished; the mount unmounts through the store's dismiss.
    return { ...FULLY_VISIBLE, overlayOpacity: 0 };
  }
  const anchor = FIGURE_ANCHORS[kind];
  let pose: DragonFramePose;
  if (anchor.entrance === "recoil") {
    // finding → dragon → recoil and shock → replica, the mockup's beats.
    const inMs = elapsedMs - RECOIL_DELAY_MS;
    if (inMs <= 0) {
      pose = { ...FULLY_VISIBLE, figureTranslateX: RECOIL_FROM.x * width, figureTranslateY: RECOIL_FROM.y * height };
    } else if (inMs < RECOIL_MS * 0.4) {
      pose = {
        ...FULLY_VISIBLE,
        figureTranslateX: segment(inMs, 0, RECOIL_MS * 0.4, RECOIL_FROM.x * width, 0),
        figureTranslateY: segment(inMs, 0, RECOIL_MS * 0.4, RECOIL_FROM.y * height, 0),
      };
    } else if (inMs < RECOIL_MS * 0.65) {
      pose = {
        ...FULLY_VISIBLE,
        figureTranslateX: segment(inMs, RECOIL_MS * 0.4, RECOIL_MS * 0.65, 0, RECOIL_REST.x * width),
        figureTranslateY: segment(inMs, RECOIL_MS * 0.4, RECOIL_MS * 0.65, 0, RECOIL_REST.y * height),
        figureRotate: segment(inMs, RECOIL_MS * 0.4, RECOIL_MS * 0.65, 0, RECOIL_REST.rotate),
        figureScale: segment(inMs, RECOIL_MS * 0.4, RECOIL_MS * 0.65, 1, RECOIL_REST.scale),
      };
    } else if (inMs < RECOIL_MS) {
      pose = {
        ...FULLY_VISIBLE,
        figureTranslateX: segment(inMs, RECOIL_MS * 0.65, RECOIL_MS, RECOIL_REST.x * width, RECOIL_END.x * width),
        figureTranslateY: segment(inMs, RECOIL_MS * 0.65, RECOIL_MS, RECOIL_REST.y * height, RECOIL_END.y * height),
        figureRotate: segment(inMs, RECOIL_MS * 0.65, RECOIL_MS, RECOIL_REST.rotate, RECOIL_END.rotate),
        figureScale: segment(inMs, RECOIL_MS * 0.65, RECOIL_MS, RECOIL_REST.scale, RECOIL_END.scale),
      };
    } else {
      pose = {
        ...FULLY_VISIBLE,
        figureTranslateX: RECOIL_END.x * width,
        figureTranslateY: RECOIL_END.y * height,
        figureRotate: RECOIL_END.rotate,
        figureScale: RECOIL_END.scale * breatheScale(elapsedMs, SECRET_SPEECH_AT_MS),
      };
    }
  } else {
    const from = anchor.entrance === "peek-up" ? PEEK_UP_FROM : PEEK_RIGHT_FROM;
    pose = {
      ...FULLY_VISIBLE,
      figureTranslateX: segment(elapsedMs, 0, ENTRANCE_MS, from.x * width, 0),
      figureTranslateY: segment(elapsedMs, 0, ENTRANCE_MS, from.y * height, 0),
      figureScale: elapsedMs >= ENTRANCE_MS ? breatheScale(elapsedMs, ENTRANCE_MS) : 1,
    };
  }
  const speechAt = SPEECH_ANCHORS[kind].atMs;
  const exited = elapsedMs >= EXIT_AT_MS;
  return {
    ...pose,
    markerOpacity: kind === "secret" ? popOpacity(elapsedMs, MARKER_AT_MS, MARKER_MS) : 0,
    markerScale: kind === "secret" ? popScale(elapsedMs, MARKER_AT_MS, MARKER_MS) : 0.2,
    shockOpacity: kind === "secret" ? popOpacity(elapsedMs, SHOCK_AT_MS, SHOCK_MS) : 0,
    shockScale: kind === "secret" ? popScale(elapsedMs, SHOCK_AT_MS, SHOCK_MS) : 0.2,
    speechOpacity: elapsedMs < speechAt ? 0 : ease((elapsedMs - speechAt) / SPEECH_MS),
    speechRisePx: elapsedMs < speechAt ? 9 : segment(elapsedMs, speechAt, speechAt + SPEECH_MS, 9, 0),
    overlayOpacity: exited ? segment(elapsedMs, EXIT_AT_MS, DRAGON_TOTAL_MS, 1, 0) : 1,
    exitDropPx: exited ? segment(elapsedMs, EXIT_AT_MS, DRAGON_TOTAL_MS, 0, 0.12 * height) : 0,
  };
}

// The sampling windows of each reaction: a state update happens only inside
// them, 32 ms apart (the splash's phase-aware clock; a gap between windows
// jumps its still hold outright). A gap must be a real still hold — nothing
// may move across it.
const BASIC_WINDOWS: readonly (readonly [number, number])[] = [
  [0, ENTRANCE_MS],
  [ENTRANCE_MS, ENTRANCE_MS + SPEECH_MS],
  [ENTRANCE_MS + SPEECH_MS, EXIT_AT_MS],
  [EXIT_AT_MS, DRAGON_TOTAL_MS],
];
// The secret chain never holds still between its beats: the finding pops
// while the dragon enters and recoils, the shock pops over the recoil's end,
// the replica rises into the breathing hold. It samples unbroken from the
// finding to the exit — only the dark start before the finding is still.
const SECRET_WINDOWS: readonly (readonly [number, number])[] = [[MARKER_AT_MS, DRAGON_TOTAL_MS]];

export function nextDragonSampleMs(kind: DragonReactionKind, elapsedMs: number): number | null {
  for (const [start, end] of kind === "secret" ? SECRET_WINDOWS : BASIC_WINDOWS) {
    if (elapsedMs < start) return start;
    if (elapsedMs < end) return Math.min(end, elapsedMs + 32);
  }
  return null;
}

// ---- The figure: one Svg, the manifest's layers, the chosen mouth. ----
// The manifest's layers and the three mouths are the same shape — an ordered
// list of vector paths — so one renderer draws both; the wrappers only pick
// the list.
function VectorPaths({ paths }: { paths: readonly DragonVectorPath[] }) {
  return (
    <>
      {paths.map((part, index) =>
        part.ellipse ? (
          <Ellipse
            key={index}
            cx={part.ellipse.cx}
            cy={part.ellipse.cy}
            rx={part.ellipse.rx}
            ry={part.ellipse.ry}
            fill={part.fill}
            transform={part.transform}
          />
        ) : (
          <Path
            key={index}
            d={part.d}
            fill={part.fill}
            stroke={part.stroke}
            strokeWidth={part.strokeWidth}
            strokeLinecap={part.strokeLinecap}
            strokeLinejoin="round"
            transform={part.transform}
          />
        ),
      )}
    </>
  );
}

const VectorPart = memo(function VectorPart({ name }: { name: DragonLayerName }) {
  return <VectorPaths paths={DRAGON_LAYERS[name]} />;
});

const MouthPart = memo(function MouthPart({ mouth }: { mouth: DragonMouthName }) {
  return (
    <G testID="dragon-mouth">
      <VectorPaths paths={DRAGON_MOUTHS[mouth]} />
    </G>
  );
});

// memo: the pose moves on the outer container, so between two mouth changes
// the figure's props are stable and its Svg tree skips a frame's re-render.
export const DragonFigure = memo(function DragonFigure({
  mouth,
  paws,
  mirrored,
}: {
  mouth: DragonMouthName;
  paws: boolean;
  mirrored: boolean;
}) {
  return (
    // The ONE Svg of the composition — every layer shares its viewBox, so the
    // layers can never scale independently.
    <Svg testID="dragon-figure-svg" width="100%" height="100%" viewBox="0 0 1024 1024" accessible={false}>
      {/* The one inner group of the figure-relative pose: the mirror flips the
          whole head with its paws together (the splash's facing idiom). */}
      <G testID="dragon-mirror" transform={`translate(512 0) scale(${mirrored ? -1 : 1} 1) translate(-512 0)`}>
        {DRAGON_LAYER_ORDER.filter((name) => name !== "legLeft" && name !== "legRight").map((name) => (
          // The mouth takes its manifest slot — after the jaw, under the eye
          // rim — instead of lying over the whole head.
          <Fragment key={name}>
            <VectorPart name={name} />
            {name === DRAGON_MOUTH_AFTER ? <MouthPart mouth={mouth} /> : null}
          </Fragment>
        ))}
        {/* The legs last — the manifest's overlay order; skipped together, the
            chin below them has no cutouts and stays solid. */}
        {paws ? <VectorPart name="legLeft" /> : null}
        {paws ? <VectorPart name="legRight" /> : null}
      </G>
    </Svg>
  );
});

// The mockup's fixed art tones (the bubble and marks sit on the light map
// art like the menu's medallions — theme-independent by the same note) — the
// dragon tokens of components/design-tokens.ts.
const bubble = dragonTones.bubble;
const dragonInk = dragonTones.dragonInk;
const markInk = dragonTones.markInk;
const markerBg = dragonTones.markerBg;
const markerRim = dragonTones.markerRim;
const markerGlow = dragonTones.markerGlow;

function SpeechBubble({
  left,
  right,
  bottom,
  maxWidth,
  width,
  opacity,
  risePx,
  text,
}: {
  left?: number;
  right?: number;
  bottom: number;
  maxWidth: number;
  width: number;
  opacity: number;
  risePx: number;
  text: string;
}) {
  const u = width / 344;
  const style: StyleProp<ViewStyle> = {
    position: "absolute",
    left,
    right,
    bottom,
    maxWidth,
    opacity,
    transform: [{ translateY: risePx * u }],
    backgroundColor: bubble,
    borderRadius: 15 * u,
    paddingVertical: 9 * u,
    paddingHorizontal: 12 * u,
    shadowColor: dragonTones.artShadow,
    shadowOpacity: 0.17,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  };
  return (
    <View testID="dragon-speech" style={style} accessibilityLiveRegion="polite">
      <ScaledText style={{ color: dragonInk, fontSize: 23 * u, lineHeight: 26 * u, fontFamily: tokens.fontFamilyDragon }}>
        {text}
      </ScaledText>
      {/* The bubble's tail — a small triangle under its left edge. */}
      <Svg width={10 * u} height={9 * u} viewBox="0 0 10 9" style={{ position: "absolute", bottom: -8 * u, left: 25 * u }}>
        <Path d="M0 0 L10 0 L2 9 Z" fill={bubble} />
      </Svg>
    </View>
  );
}

export function DragonOverlay({
  kind,
  paws,
  startedAt,
  now,
  width,
  height,
  reduceMotion,
  speech,
  testID = "dragon-overlay",
}: {
  kind: DragonReactionKind;
  paws: boolean;
  startedAt: number;
  now: number;
  width: number;
  height: number;
  reduceMotion: boolean;
  speech: DragonStrings;
  testID?: string;
}) {
  const pose = dragonFramePose(kind, Math.max(0, now - startedAt), width, height, reduceMotion);
  const anchor = FIGURE_ANCHORS[kind];
  const speechAnchor = SPEECH_ANCHORS[kind];
  const u = width / 344;
  // The figure box in screen px — the bubble anchors to it (just above the
  // head top), the way the mockup holds them together on any screen.
  const { left: figureLeft, width: figureWidth } = dragonFigureBox(kind, width);
  const figureBottomPx = anchor.bottomFraction * height;
  const figureTopPx = figureBottomPx + figureWidth;
  // Bubbles left of the figure (curious, secret) anchor by their RIGHT edge,
  // right-of-figure bubbles by their left edge (the mockup's side,
  // figure-relative on every screen). The accepted anchors keep every bubble
  // inside the screen by arithmetic: a right-anchored bubble's left edge is
  // its right edge minus the mockup width — 227u − 210u = 17u for the secret,
  // 198u − 180u = 18u for the curious — clear of the 12u margin on any width
  // (every term scales with it), and the left-anchored bubbles sit at 122u
  // and 43.5u. The placement test pins those anchors; no runtime cap exists.
  const rightOfFigure = speechAnchor.rightOfFigure;
  const speechRight = rightOfFigure === null ? 0 : width - (figureLeft + rightOfFigure * figureWidth);
  const speechLeft = figureLeft + (speechAnchor.leftOfFigure ?? 0) * figureWidth;
  const speechBottom = figureTopPx + speechAnchor.aboveFigure * figureWidth;
  const speechMaxWidth = speechAnchor.maxWidthFraction * width;
  const figureTransform: StyleProp<ViewStyle> = {
    transform: [
      { translateX: pose.figureTranslateX },
      { translateY: pose.figureTranslateY + pose.exitDropPx },
      { rotate: `${pose.figureRotate}deg` },
      { scale: pose.figureScale },
    ],
  };
  const speechText = speech[kind];
  return (
    // pointerEvents none on the root: it disables the whole subtree with it
    // (Android PointerEvents.NONE, iOS hitTest) — the overlay rides above the
    // host screen without ever taking a tap or a layout slot.
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: pose.overlayOpacity }]} testID={testID}>
      {kind === "secret" ? (
        // The finding of the secret chain — the mockup's ✦ marker popping
        // over the assembled menu before the dragon enters.
        <View
          testID="dragon-marker"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: "absolute",
            left: 0.19 * width,
            top: 0.58 * height,
            width: 48 * u,
            height: 48 * u,
            opacity: pose.markerOpacity,
            transform: [{ scale: pose.markerScale }],
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 24 * u,
            borderWidth: 2 * u,
            borderColor: markerRim,
            backgroundColor: markerBg,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: 48 * u,
              height: 48 * u,
              borderRadius: 24 * u,
              borderWidth: 10 * u,
              borderColor: markerGlow,
              opacity: 0.35,
            }}
          />
          <ScaledText style={{ color: markInk, fontSize: 29 * u, fontWeight: "600" }}>✦</ScaledText>
        </View>
      ) : null}
      {/* ONE outer container moves the whole figure: translate, rotate and
          scale ride the wrapper, the SVG tree below never re-lays out. */}
      <View
        testID="dragon-figure"
        pointerEvents="none"
        style={{
          position: "absolute",
          width: figureWidth,
          height: figureWidth,
          bottom: figureBottomPx,
          left: figureLeft,
          ...figureTransform,
        }}
      >
        <DragonFigure mouth={anchor.mouth} paws={paws} mirrored={anchor.mirror} />
      </View>
      {kind === "secret" ? (
        <View
          testID="dragon-shock"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: "absolute",
            right: 13 / 344 * width,
            bottom: 350 / 618 * height,
            opacity: pose.shockOpacity,
            transform: [{ scale: pose.shockScale }, { rotate: "14deg" }],
            backgroundColor: bubble,
            borderRadius: 12 * u,
            paddingHorizontal: 7 * u,
            paddingVertical: 3 * u,
            shadowColor: dragonTones.artShadow,
            shadowOpacity: 0.25,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          }}
        >
          <ScaledText style={{ color: markInk, fontSize: 34 * u, fontWeight: "700" }}>?!</ScaledText>
        </View>
      ) : null}
      <SpeechBubble
        left={rightOfFigure === null ? speechLeft : undefined}
        right={rightOfFigure === null ? undefined : speechRight}
        bottom={speechBottom}
        maxWidth={speechMaxWidth}
        width={width}
        opacity={pose.speechOpacity}
        risePx={pose.speechRisePx}
        text={speechText}
      />
    </View>
  );
}

// The screens' one mount line: subscribes to the trigger store binding the
// host screen passes (the GuideHintMount idiom — the component zone keeps no
// runtime controller imports), owns the phase-aware clock and renders nothing
// while the overlay is idle. The auto-hide rides the same clock: at the total
// duration it calls the binding's dismiss. The clock's samples are the mount's
// own state — a frame re-renders the overlay alone, never the host screen.
interface DragonOverlayBinding {
  readonly kind: DragonReactionKind | null;
  readonly paws: boolean;
  readonly startedAt: number;
  readonly dismiss: () => void;
}

const passSubscribe = (): (() => void) => () => {};
const passGetState = (): DragonOverlayBinding | null => null;

export function DragonOverlayMount({
  store,
  locale,
}: {
  store: {
    readonly subscribe: (listener: () => void) => () => void;
    readonly getState: () => DragonOverlayBinding;
  } | null | undefined;
  locale: string;
}) {
  const state = useSyncExternalStore(store?.subscribe ?? passSubscribe, store?.getState ?? passGetState);
  const reduceMotion = useReducedMotion() ?? false;
  const now = useDragonOverlayClock(store, state, reduceMotion);
  const { width, height } = useWindowDimensions();
  if (!state || state.kind === null) return null;
  const strings = dragonStrings(locale);
  return (
    <DragonOverlay
      kind={state.kind}
      paws={state.paws}
      startedAt={state.startedAt}
      now={now ?? state.startedAt}
      width={width}
      height={height}
      reduceMotion={reduceMotion}
      speech={strings}
    />
  );
}

// The clock of a playing reaction — the animated-splash driver idiom
// (app/index.tsx): phase-aware setTimeout steps through nextDragonSampleMs
// while something moves, the dismiss rides the same loop at the total
// duration, and reduced motion answers the final pose without any sampling.
// Private to the mount: the samples live in the mount's own state.
// `state` is a dependency on purpose: every trigger commits a new state
// object, and the effect re-runs on it — the cleanup cancels the previous
// run's timers, its auto-hide included, and the new run starts from the new
// `startedAt`.
function useDragonOverlayClock(
  store: { readonly getState: () => DragonOverlayBinding } | null | undefined,
  state: DragonOverlayBinding | null,
  reduceMotion: boolean,
): number | null {
  const [now, setNow] = useState<number | null>(null);
  const kind = state?.kind ?? null;
  useEffect(() => {
    if (kind === null || state === null) {
      setNow(null);
      return;
    }
    const startedAt = state.startedAt;
    const hide = setTimeout(() => store?.getState().dismiss(), Math.max(0, DRAGON_TOTAL_MS - (Date.now() - startedAt)));
    if (reduceMotion) {
      // The final pose and the replica, no fly-through, no sampling loop.
      setNow(startedAt);
      return () => clearTimeout(hide);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      timer = undefined;
      const elapsed = Date.now() - startedAt;
      setNow(Date.now());
      const next = nextDragonSampleMs(kind, elapsed);
      if (next !== null) {
        timer = setTimeout(tick, Math.max(1, startedAt + next - Date.now()));
      }
    };
    timer = setTimeout(tick, 32);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      clearTimeout(hide);
    };
  }, [kind, reduceMotion, store, state]);
  return now;
}
