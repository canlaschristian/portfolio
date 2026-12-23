import type { Vector3 } from 'three';
import { glide } from '../maths';
import { vec } from '../three-helpers';

/** The radius of the coin. */
export const COIN = 0.13;

/**
 * The places where the fare stops on its way through the cabin. In turn: where somebody holds it,
 * and where that person and the next one meet over the aisle.
 */
const PLACES = [
  vec(-2.12, 1.74, 0.32), // The passenger who pays holds it up.
  vec(-1.98, 1.58, 0.02),
  vec(-1.56, 1.45, -0.34),
  vec(-1.37, 1.56, 0),
  vec(-1.1, 1.72, 0.33),
  vec(-0.75, 1.6, 0),
  vec(-0.33, 1.45, -0.34),
  vec(0.07, 1.58, 0),
  vec(0.54, 1.72, 0.33),
  vec(0.75, 1.6, 0.1),
  vec(1.06, 1.97, -0.1), // The driver holds it up, and then puts it in the tray.
  vec(1.38, 1.42, 0.02),
];

/**
 * Where the fare is, in the space of the jeepney. `u`: 0 is with the passenger who pays, 1 to 4 are
 * with those who pass it on, 5 is with the driver, and 6 is in the tray. Half way between two
 * numbers is where two hands meet.
 */
export function fareWay(u: number): Vector3 {
  // Two places for each person, and a single step from the driver's hand to the tray.
  const along = u < 5 ? u * 2 : u + 5;
  const i = Math.min(PLACES.length - 2, Math.floor(along));
  // It rests a moment at each place, and goes from one to the next in a small arc.
  const k = glide((along - i - 0.14) / 0.72);
  const place = PLACES[i].clone().lerp(PLACES[i + 1], k);
  place.y += 0.04 * Math.sin(Math.PI * k);
  return place;
}
