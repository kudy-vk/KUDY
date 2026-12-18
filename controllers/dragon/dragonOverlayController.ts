// The dragon-overlay integration (2026-11-29/30, option A per the owner's
// decision DR1 — docs/design/brand/decisions.md#dragon-option-a — and the
// accepted set
// local-design/dragon-overlay-2026-11-29/option-a-components/README.md) — the
// trigger state of the reaction overlay. Hooks-as-controller over the pinned
// store helper (19 §2.2, the createControllerStore idiom): a pure vanilla
// store, drivable in Node tests without React or timers — the presentation
// clock and the auto-hide live in the mount (components/dragon-overlay.tsx),
// which calls `dismiss` through the store binding it is given.
//
// The explicit trigger is the point of this module: the app has no secret
// discovery event yet — the physical treasures and compass secret points of
// decision B10 are deferred (docs/design/brand/decisions.md, row B10) — so
// nothing wires these actions to a production event. When that event is
// picked for the secret chain (the owner declined the stand-in of the
// assembled menu on 2026-12-18 — decisions.md, DR6), the wiring calls
// `showDragonReaction("secret")` at
// the moment the finding appears — the overlay then plays the accepted
// sequence (finding → dragon → recoil and shock → replica). The same holds
// for invite/curious/cheer: future mascot moments call the matching action;
// today only the demo trigger (EXPO_PUBLIC_DEMO_MODE) calls them.
import { createControllerStore, type ControllerStore } from "../createControllerStore.ts";
import type { DragonReactionKind } from "../../contracts/ui-message-types.ts";

export interface DragonOverlayState {
  // The playing reaction; null while the overlay is idle (nothing renders).
  readonly kind: DragonReactionKind | null;
  // The anatomy check renders the head alone — the chin stays solid without
  // the paws (the option-A README's anatomy note).
  readonly paws: boolean;
  // The trigger wall-clock: the mount's sampling clock derives every pose
  // from `now - startedAt`. Each trigger commits a NEW state object, and the
  // mount restarts its clock on that identity — a trigger restarts cleanly.
  readonly startedAt: number;
}

export interface DragonOverlayActions {
  // Every call starts a scene from its first pose, a playing one included.
  // `paws` is per call: on unless the call says otherwise — a head-only check
  // never carries over to the next trigger.
  show: (kind: DragonReactionKind, opts?: { readonly paws?: boolean }) => void;
  dismiss: () => void;
}

export type DragonOverlayStore = ControllerStore<DragonOverlayState & DragonOverlayActions>;

export function createDragonOverlayStore(): DragonOverlayStore {
  return createControllerStore<DragonOverlayState & DragonOverlayActions>((set) => ({
    kind: null,
    paws: true,
    startedAt: 0,
    show: (kind, opts) => set({ kind, paws: opts?.paws ?? true, startedAt: Date.now() }),
    // A dismiss on the idle store keeps its object: only a change commits.
    dismiss: () =>
      set((state) => (state.kind === null ? state : { kind: null })),
  }));
}

// The one overlay state of the app: reactions never overlap — a show during
// a playing reaction restarts the scene with the new kind.
export const dragonOverlayStore: DragonOverlayStore = createDragonOverlayStore();

// The explicit trigger functions — the API a future event wires (see the
// module note) and the demo trigger calls. Kept as plain functions so the
// call sites never reach into the store shape.
export function showDragonReaction(kind: DragonReactionKind, opts?: { readonly paws?: boolean }): void {
  dragonOverlayStore.getState().show(kind, opts);
}

export function dismissDragonReaction(): void {
  dragonOverlayStore.getState().dismiss();
}

// The NAMED animations (owner's decision of 2026-11-30, recorded in
// docs/design/brand/decisions.md#dragon-option-a: «анімацыі мусяць мець назвы,
// потым мы іх будзем прывязваць на трыгеры») — one function per accepted
// reaction, OFF in the system: nothing calls them from production today;
// the future triggers bind these names, the demo row calls them to show the
// scenes.
export function showDragonInvite(): void {
  showDragonReaction("invite");
}

export function showDragonCurious(): void {
  showDragonReaction("curious");
}

export function showDragonCheer(): void {
  showDragonReaction("cheer");
}

export function showDragonSecret(): void {
  showDragonReaction("secret");
}
