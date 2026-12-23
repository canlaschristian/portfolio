import { Color, ColorRepresentation, Vector3 } from 'three';

export function vec(x: number, y: number, z: number): Vector3 {
  return new Vector3(x, y, z);
}

const other = new Color();

/** Writes the colour that lies the share `k` of the way from `a` to `b` into `out`. */
export function mixColours(
  a: ColorRepresentation,
  b: ColorRepresentation,
  k: number,
  out: Color,
): Color {
  return out.set(a).lerp(other.set(b), k);
}

/** A breath between two pieces of work, so that a tap or a swipe is answered at once. */
export function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}
