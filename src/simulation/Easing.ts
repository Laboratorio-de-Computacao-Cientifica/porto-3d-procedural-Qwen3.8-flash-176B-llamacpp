// Easing used by crane/vehicle animation so movements accelerate and decelerate.

export function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

export function easeInOut(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x); // smoothstep
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
