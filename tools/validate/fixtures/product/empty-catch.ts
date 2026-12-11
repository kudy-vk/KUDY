// Negative probe: an empty catch — no-empty.
export function swallow(run: () => void) {
  try {
    run();
  } catch {}
}
