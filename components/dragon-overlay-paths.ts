// The option-A dragon overlay's vector parts (2026-11-29; the owner's choice
// of variant A is decision DR1 in
// docs/design/brand/decisions.md#dragon-option-a). Every d here is the
// verbatim copy of the accepted local-design component set —
// local-design/dragon-overlay-2026-11-29/option-a-components/*.svg (manifest
// layerOrder: horn-near, horn-far, chin, face, eye-whites, pupils, jaw, mouth,
// eye-rim, leg-left, leg-right; expressions mouth-smile/open/shock), built by
// that set's build-body-variants.py from the accepted KUDY icon paths
// (assets/kudy-splash/dragon-paths.json); the fills and strokes name the set's
// tones from components/design-tokens.ts (dragonTones) — the colour literals
// live there (the lint rule), the values are the set's verbatim. The layer
// order and the common
// viewBox (0 0 1024 1024) are the manifest's; the chin layer stays solid —
// the legs carry no cutouts, they only overlay it, so a head without paws
// keeps an unbroken chin (the README's anatomy note).
//
// The coordinates live in the one shared 1024 space; layers with a transform
// carry the icon-space conversion of the accepted icon (translate + flip +
// 0.2 scale) exactly as the source SVG states it.
import { dragonTones } from "./design-tokens";

export interface DragonVectorPath {
  readonly d?: string;
  readonly ellipse?: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number };
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly strokeLinecap?: "round" | "butt";
  readonly transform?: string;
}

const ICON_TRANSFORM = "translate(0 1024) scale(0.2 -0.2)";

export const DRAGON_LAYERS: Record<DragonLayerName, readonly DragonVectorPath[]> = {
  hornNear: [
    { d: "M348 267 C365 262 382 218 403 194 C448 151 511 127 572 106 C614 90 641 64 650 65 C668 60 664 82 653 111 C639 146 607 180 579 210 C565 228 552 242 544 254 C497 229 443 232 394 251 C373 259 357 267 348 267Z", fill: dragonTones.horn },
  ],
  hornFar: [
    { d: "M4451 4305 c-9 -5 -34 -26 -56 -45 -74 -63 -170 -121 -297 -178 -17 -7 -81 -32 -143 -54 -144 -53 -188 -72 -267 -112 -152 -75 -259 -154 -352 -256 -67 -75 -88 -105 -88 -128 0 -23 7 -28 97 -70 228 -105 398 -230 532 -389 19 -22 37 -42 41 -45 13 -7 23 8 35 53 29 111 33 123 58 192 56 153 130 298 191 375 9 11 26 34 38 52 20 30 37 51 99 127 73 90 152 235 164 301 1 11 6 30 10 43 29 102 -2 170 -62 134z", fill: dragonTones.horn, transform: ICON_TRANSFORM },
  ],
  chin: [
    { d: "M170 680 C330 650 620 680 790 690 L806 823 C740 920 625 958 520 954 C385 951 255 852 170 680Z", fill: dragonTones.jaw },
  ],
  face: [
    { d: "M1190 4030 c-75 -23 -108 -84 -107 -200 1 -122 24 -197 111 -362 12 -22 19 -42 17 -47 -1 -5 -32 -39 -68 -76 -106 -109 -183 -206 -269 -338 -46 -70 -37 -62 -151 -136 -175 -113 -252 -205 -291 -345 -8 -32 -15 -142 -10 -163 5 -21 12 -14 30 29 71 162 211 249 393 242 74 -3 119 -16 183 -53 22 -12 48 -27 58 -33 29 -16 28 -6 -2 38 -16 23 -31 48 -35 57 -18 35 -34 99 -37 146 -4 63 10 115 55 209 48 98 76 135 158 217 101 102 176 150 287 188 141 47 264 41 365 -19 197 -116 263 -439 140 -685 -77 -155 -218 -278 -368 -321 -61 -18 -95 -20 -178 -13 -40 3 -73 5 -74 3 -2 -1 5 -7 15 -12 30 -19 132 -49 266 -79 220 -48 330 -91 555 -219 170 -98 215 -117 580 -260 152 -59 177 -68 177 -60 0 2 -22 25 -50 51 -120 113 -161 258 -126 440 29 147 88 253 208 374 202 202 427 272 634 197 167 -60 299 -231 345 -446 15 -73 15 -200 0 -272 -36 -170 -125 -308 -240 -377 -63 -37 -186 -74 -273 -82 -53 -5 -73 -8 -73 -13 0 -5 48 -16 140 -32 126 -23 190 -46 264 -95 158 -105 231 -263 198 -428 -5 -22 -7 -42 -6 -43 6 -6 23 8 58 49 65 73 110 160 131 251 19 82 22 133 18 376 -6 420 -14 564 -39 713 -12 77 -11 85 20 102 13 7 36 21 51 31 15 10 38 24 52 32 48 29 162 134 213 197 67 83 116 189 117 250 1 117 -162 165 -356 105 -100 -31 -162 -63 -267 -138 -40 -28 -44 -27 -94 37 -156 203 -328 333 -591 450 -63 28 -79 41 -79 63 0 20 10 40 40 78 37 47 37 55 2 75 -11 7 -24 16 -27 20 -10 12 -91 60 -154 92 -124 62 -250 103 -408 133 -102 18 -294 26 -398 14 -210 -23 -389 -75 -584 -171 -38 -19 -64 -29 -71 -28 -11 3 -29 22 -75 81 -17 23 -41 48 -52 56 -11 8 -26 20 -33 27 -65 71 -235 142 -295 123z", fill: dragonTones.head, stroke: dragonTones.head, strokeWidth: 18, transform: ICON_TRANSFORM },
  ],
  eyeWhites: [
    { d: "M1578 3352 c-118 -21 -241 -95 -354 -211 -80 -83 -140 -177 -174 -272 -14 -39 -20 -149 -10 -188 19 -79 124 -188 240 -250 108 -58 249 -80 341 -53 34 10 26 17 -22 17 -83 0 -139 18 -197 62 -101 76 -139 207 -102 349 38 150 173 297 318 346 113 38 219 28 303 -30 55 -37 62 -23 26 51 -34 72 -87 126 -154 157 -65 31 -131 37 -215 22z M1800 3046 c-67 -22 -98 -77 -80 -142 20 -70 126 -98 183 -48 58 51 52 143 -12 178 -23 13 -69 19 -91 12z M3397 2738 c-52 -10 -98 -26 -152 -54 -44 -22 -100 -62 -104 -74 -1 -3 26 -5 75 -5 90 0 113 -5 177 -37 140 -72 223 -208 223 -368 0 -272 -261 -492 -509 -430 -117 29 -213 110 -264 221 -9 19 -17 34 -20 34 -13 0 17 -95 45 -140 68 -113 182 -188 360 -236 60 -16 60 -16 187 -16 142 0 161 2 230 35 139 66 235 203 276 393 36 169 -15 388 -123 522 -101 126 -247 183 -401 155z M3159 2507 c-57 -21 -92 -84 -78 -140 7 -28 43 -70 71 -83 55 -24 129 5 156 63 44 94 -52 196 -149 160z", fill: dragonTones.eyeWhite, transform: ICON_TRANSFORM },
  ],
  pupils: [
    { d: "M1618 3429 c-47 -5 -141 -35 -191 -61 -72 -36 -127 -78 -200 -150 -129 -129 -204 -269 -211 -390 -3 -55 3 -62 14 -17 66 280 349 537 608 553 151 9 284 -85 332 -234 16 -51 10 -54 -37 -21 -82 57 -160 72 -261 52 -172 -36 -320 -179 -368 -356 -15 -56 -16 -147 -2 -192 40 -133 147 -213 284 -213 82 1 173 28 242 72 64 42 145 138 187 222 114 229 72 521 -94 659 -36 30 -100 64 -136 72 -35 7 -123 10 -167 4z m253 -381 c64 -23 95 -93 67 -150 -17 -35 -41 -56 -76 -66 -83 -24 -160 38 -151 120 9 74 88 122 160 96z M3419 2825 c-81 -10 -207 -65 -291 -129 -209 -155 -335 -383 -313 -563 22 -181 118 -305 275 -354 32 -10 48 -11 108 -11 65 0 72 1 117 16 115 40 216 136 264 252 76 183 11 403 -149 507 -82 53 -164 70 -263 56 -23 -3 -43 -4 -45 -2 -9 9 63 63 127 95 78 39 175 61 251 56 210 -12 380 -192 428 -450 12 -69 8 -209 -9 -273 -31 -116 -76 -197 -156 -279 -30 -31 -53 -57 -52 -59 5 -5 46 14 76 35 194 139 279 450 192 711 -67 203 -212 351 -378 385 -44 8 -140 12 -182 7z m-160 -323 c32 -15 52 -44 61 -84 19 -81 -62 -161 -145 -144 -68 14 -116 82 -100 143 23 86 104 124 184 85z", fill: dragonTones.pupil, transform: ICON_TRANSFORM },
  ],
  jaw: [
    { d: "M767 2630 c-227 -36 -380 -242 -315 -424 55 -156 193 -390 334 -566 109 -137 281 -317 416 -437 97 -86 88 -82 145 -66 145 41 290 27 412 -40 163 -89 285 -252 331 -441 8 -34 14 -48 22 -53 13 -9 144 -40 221 -53 91 -15 202 -21 335 -19 146 3 141 1 154 57 20 87 63 179 122 262 36 51 130 149 179 186 65 49 162 94 244 113 51 12 177 11 233 -1 106 -22 210 -79 303 -164 16 -15 34 -29 39 -31 15 -5 31 9 50 47 24 48 29 80 27 154 -2 71 -14 109 -53 176 -40 70 -148 161 -231 196 -45 19 -131 39 -282 67 -167 30 -241 47 -297 69 -25 10 -47 18 -48 18 -3 0 -405 156 -530 206 -112 44 -206 90 -348 169 -261 146 -317 168 -547 218 -254 54 -327 86 -558 241 -97 66 -151 95 -205 108 -39 10 -117 14 -153 8z", fill: dragonTones.jaw, transform: ICON_TRANSFORM },
  ],
  eyeRim: [
    { d: "M1578 3423 c-134 -30 -254 -102 -369 -222 -152 -160 -214 -312 -184 -456 20 -96 37 -130 98 -195 138 -146 357 -219 508 -168 48 16 153 63 187 84 67 41 157 145 199 232 113 230 68 525 -98 657 -41 31 -89 58 -127 67 -37 10 -171 10 -214 1z M3378 2818 c-226 -50 -467 -276 -546 -513 -14 -42 -14 -43 -14 -165 0 -130 2 -149 26 -207 40 -99 140 -192 266 -245 111 -48 125 -50 303 -50 160 0 160 0 235 24 105 34 134 50 192 108 109 108 165 245 173 423 14 288 -173 575 -407 625 -43 9 -187 9 -228 0z", fill: "none", stroke: dragonTones.outline, strokeWidth: 45, transform: ICON_TRANSFORM },
  ],
  legLeft: [
    { d: "M260 782 C216 791 182 823 164 870 C150 912 157 953 186 975 C215 996 323 996 354 969 C376 951 365 919 340 902 C305 874 303 819 260 782Z", fill: dragonTones.paw },
    { d: "M215 934 C232 943 245 951 252 970 M269 934 C286 943 296 950 302 969", fill: "none", stroke: dragonTones.head, strokeWidth: 7, strokeLinecap: "round" },
  ],
  legRight: [
    { d: "M740 782 C783 791 816 823 834 870 C848 912 841 953 812 975 C783 996 675 996 644 969 C622 951 633 919 658 902 C693 874 697 819 740 782Z", fill: dragonTones.paw },
    { d: "M785 934 C768 943 755 951 748 970 M731 934 C714 943 704 950 698 969", fill: "none", stroke: dragonTones.head, strokeWidth: 7, strokeLinecap: "round" },
  ],
};

// The three interchangeable mouths (the manifest's expressions; the default
// is smile). The shock mouth is the one ellipse of the set.
export const DRAGON_MOUTHS: Record<DragonMouthName, readonly DragonVectorPath[]> = {
  smile: [
    { d: "M314 622 C350 704 430 728 528 701", fill: "none", stroke: dragonTones.outline, strokeWidth: 12, strokeLinecap: "round" },
  ],
  open: [
    { d: "M314 622 C350 714 430 770 528 701 C468 832 364 812 314 622Z", fill: dragonTones.outline },
  ],
  shock: [
    { ellipse: { cx: 430, cy: 700, rx: 48, ry: 63 }, fill: dragonTones.outline },
  ],
};

export type DragonMouthName = "smile" | "open" | "shock";
export type DragonLayerName =
  | "hornNear"
  | "hornFar"
  | "chin"
  | "face"
  | "eyeWhites"
  | "pupils"
  | "jaw"
  | "eyeRim"
  | "legLeft"
  | "legRight";

// The manifest layerOrder restated as the render sequence of the fixed
// layers, the legs last — reverting the order moves a layer in front of
// another and fails the render test. The mouth is not a fixed layer: it takes
// its own manifest slot right after this one.
export const DRAGON_LAYER_ORDER: readonly DragonLayerName[] = [
  "hornNear", "hornFar", "chin", "face", "eyeWhites", "pupils", "jaw", "eyeRim", "legLeft", "legRight",
] as const;
export const DRAGON_MOUTH_AFTER: DragonLayerName = "jaw";
