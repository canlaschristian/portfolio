import { BufferGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
 * Simple shapes that the pieces are put together from. Lengths run along the jeepney, widths across
 * it, all in metres.
 */

/** x is the way the jeepney drives, y is up, and z is across. */
export type Point = readonly [x: number, y: number, z: number];

/** To make something twice, once on each side of the middle. */
export const BOTH_SIDES = [1, -1] as const;

/** A box with soft edges, round its own middle. `steps`: the more, the rounder the edges. */
export function box(
  length: number,
  height: number,
  width: number,
  radius: number,
  steps = 1,
): BufferGeometry {
  return new RoundedBoxGeometry(length, height, width, steps, radius);
}

/** The same box, but it stands on the deck. */
export function standingBox(
  length: number,
  height: number,
  width: number,
  radius: number,
  steps = 1,
): BufferGeometry {
  return box(length, height, width, radius, steps).translate(0, height / 2, 0);
}

/**
 * A round bar or rope through all the points. `segments`: how many short, straight bits it is made
 * of. `bend`: how far it swings out between the points, where 0 is not at all.
 */
export function tube(
  points: readonly Point[],
  radius: number,
  segments: number,
  bend: number,
): BufferGeometry {
  const way = new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)),
    false,
    'catmullrom',
    bend,
  );
  return new TubeGeometry(way, segments, radius, 6);
}
