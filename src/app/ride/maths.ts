/** Keeps `v` between `low` and `high`. */
export function clamp(v: number, low = 0, high = 1): number {
  return Math.min(high, Math.max(low, v));
}

/** The number that lies the share `k` of the way from `a` to `b`. */
export function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/** Degrees in radians. */
export function rad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Goes from 0 to 1 while `v` goes from `a` to `b`, easing in and out. `a` may be the larger one. */
export function smoothstep(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * The same for a value that already runs from 0 to 1, with a softer start and stop:
 * for things that have weight.
 */
export function glide(v: number): number {
  const t = clamp(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** A soft bump: 1 where `v` is 0, and nearly nothing at twice its `width`. */
export function bump(v: number, width: number): number {
  return Math.exp(-((v / width) ** 2));
}

/** Moves `v` towards `goal` for `dt` seconds. The larger `speed` is, the sooner it gets there. */
export function approach(v: number, goal: number, speed: number, dt: number): number {
  return lerp(v, goal, 1 - Math.exp(-dt * speed));
}
