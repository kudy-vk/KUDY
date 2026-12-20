// G06.10.f (issue #406) — the `react-native-reanimated/mock` subpath jest
// target: delegates to the same extended stand-in as the bare specifier,
// through a separate file so expo-router's testing-library mock factory
// (jest.mock("react-native-reanimated", () => require("react-native-reanimated/mock")))
// cannot recurse into its own registry entry — the two specifiers must
// resolve to different files.
//
// That factory returns `{}` for any error thrown by this require, so a failed
// load used to surface far away as an `undefined` export: issue #581 — one
// cold full run died in app/city/about-city.test.tsx with `Easing` undefined
// at components/walk-progress.tsx and nothing named the cause. The error is
// logged before it is rethrown: the factory still swallows it, the report
// does not. Guard: test/app-jest-wiring.test.mjs.
let standIn;
try {
  standIn = require("./reanimated-stand-in.js");
} catch (error) {
  console.error("[reanimated stand-in] failed to load:", error);
  throw error;
}
module.exports = standIn;
