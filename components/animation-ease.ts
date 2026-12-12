// The shared smoothstep easing of the vector animations (the animated-splash
// idiom): the splash's and the dragon overlay's phase clocks interpolate the
// accepted keyframes through these two pure functions — one definition, no
// second variant (the copy-paste gate).
export function ease(value: number): number {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

export function segment(time: number, start: number, end: number, from: number, to: number): number {
  return from + (to - from) * ease((time - start) / (end - start));
}
