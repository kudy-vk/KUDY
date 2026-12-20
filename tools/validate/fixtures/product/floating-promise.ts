// Negative probe: a promise nobody awaits — @typescript-eslint/no-floating-promises.
export function saveLater(store: { save: () => Promise<void> }) {
  store.save();
}
