import { Stop, roadAt } from '../route';
import type { RoadPoint } from '../types';

/** From the middle of the road to the edge of the asphalt, in metres. */
export const HALF_ROAD = 1.9;

/**
 * A place beside the road: `metres` from its start, and `side` metres to the right of its middle.
 * A negative `side` is on the left.
 */
export function besideRoad(metres: number, side: number): RoadPoint {
  const { x, z, heading } = roadAt(metres);
  return {
    x: x - Math.sin(heading) * side,
    z: z + Math.cos(heading) * side,
    heading,
  };
}

/**
 * Whether the road runs along z at a stop. It starts along x and turns a corner before every next
 * stop, so the two directions take turns.
 */
export function runsAlongZ(stop: Stop): boolean {
  return Math.abs(roadAt(stop.at).heading) > 0.1;
}
