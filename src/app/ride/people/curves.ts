import { lerp, smoothstep } from '../maths';

/** The curve has this value at this place. */
export type CurvePoint = readonly [at: number, value: number];

/** Reads the value at `v` off a curve that goes from point to point in soft steps. */
export function curve(points: readonly CurvePoint[], v: number): number {
  const [end, last] = points[points.length - 1];
  if (v >= end) {
    return last;
  }
  const i = Math.max(
    1,
    points.findIndex(([at]) => at >= v),
  );
  const [from, a] = points[i - 1];
  const [to, b] = points[i];
  return lerp(a, b, smoothstep(from, to, v));
}
