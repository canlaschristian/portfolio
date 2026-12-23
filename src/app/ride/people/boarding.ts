import { bump, clamp, lerp, smoothstep } from '../maths';
import { vec } from '../three-helpers';
import type { Frame } from '../types';
import { SIDES, SIGN } from './figure/body';
import { Foot, GRIP, Hold, Stance } from './figure/stance';
import { FLOOR, PAYER, SEATS, STEP, Seat, seated } from './seats';
import { Foothold, sitDown, walking } from './walking';

/* Getting on, and getting off at the end. */

/** A point on the way to the door: the middle between the feet, and the heading. */
type Waypoint = readonly [x: number, height: number, z: number, heading: number];

/** Both ways begin outside the picture. This one comes along the road from behind. */
// prettier-ignore
const FROM_BEHIND: readonly Waypoint[] = [
  [-5.75, 0, 0.64, 1.72], [-5.32, 0, 0.58, 1.72], [-4.88, 0, 0.51, 1.72], [-4.44, 0, 0.44, 1.73],
  [-4, 0, 0.37, 1.74], [-3.58, 0, 0.28, 1.76], [-3.2, 0, 0.16, 1.8],
];

/** And this one along the kerb. */
// prettier-ignore
const ALONG_KERB: readonly Waypoint[] = [
  [-2.98, 0, 3.7, 3.15], [-2.98, 0, 3.26, 3.15], [-2.99, 0, 2.82, 3.16], [-3, 0, 2.38, 3.18],
  [-3.01, 0, 1.94, 3.22], [-3.03, 0, 1.5, 3.25], [-3.09, 0, 1.06, 3.2], [-3.16, 0, 0.62, 2.95],
  [-3.1, 0, 0.24, 2.4],
];

/** The footholds of everybody on the way to their seat, by the number of the seat. */
const WAYS = {
  fromBehind: SEATS.map((seat) => wayTo(seat, FROM_BEHIND)),
  alongKerb: SEATS.map((seat) => wayTo(seat, ALONG_KERB)),
};

export type Way = keyof typeof WAYS;

/** To the door, up the step at the back, down the aisle, and a turn in front of the seat. */
function wayTo(seat: Seat, start: readonly Waypoint[]): Foothold[] {
  const way: Waypoint[] = [...start, [-2.87, STEP, 0.04, 1.75], [-2.5, FLOOR, 0, 1.6]];
  const steps = Math.max(1, Math.round((seat.x + 2.5) / 0.45));
  for (let i = 1; i <= steps; i++) {
    way.push([lerp(-2.5, seat.x, i / steps), FLOOR, 0, Math.PI / 2]);
  }

  // Left and right in turn, a little beside the middle.
  const footholds = way.map(([x, y, z, heading], i): Foothold => {
    const aside = SIGN[SIDES[i % 2]] * 0.07;
    return { x: x + aside * Math.cos(heading), y, z: z - aside * Math.sin(heading), heading };
  });
  // The last two are where the feet stay when somebody sits.
  const { left, right } = seated(seat).feet;
  const lastTwo = footholds.length % 2 ? [right, left] : [left, right];
  return [...footholds, ...lastTwo.map(footholdOf)];
}

function footholdOf({ at, heading }: Foot): Foothold {
  return { x: at.x, y: at.y, z: at.z, heading };
}

/**
 * How far somebody has got with getting on at this moment: 0 to 1, and more than that once they
 * sit. The five who pass on the fare get on while the roof lifts off, before the new text comes in.
 * The others come from the moment the camera looks down.
 */
export function arrival(
  { passesFare, order }: Seat,
  { x0, x1, x2, d2 }: Pick<Frame, 'x0' | 'x1' | 'x2' | 'd2'>,
): number {
  if (passesFare) {
    return (x0 - 0.04 - (4 - order) * 0.05) / 0.34;
  }
  if (x2 > 0) {
    return 2; // They have all been sitting for a while.
  }
  // How far into the section Tools the visitor is; below 0 on the way there. It grows evenly with
  // the scrolling, so that people do not walk faster or slower half way.
  const scrolled = d2 + (x1 - 1) * 1.33;
  return (scrolled + 0.5 - order * 0.085) / 0.5;
}

/** Getting on. `k`: 0 to 1, see `arrival`. `null` as long as they are not here yet. */
export function boarding(seat: Seat, way: Way, k: number): Stance | null {
  const footholds = WAYS[way][seat.number];
  const steps = footholds.length - 1;
  // They walk until `k` is 0.8, all of them at the same pace. So those with a short way start
  // later, and nobody has to overtake.
  const mostSteps = Math.max(...WAYS[way].map(({ length }) => length)) - 1;
  const n = steps - ((0.8 - k) / 0.8) * mostSteps;
  if (n <= 0) {
    return null;
  }

  const stance = walking(footholds, n, seat.passenger.size);
  stance.seen = smoothstep(0, 1, n);
  const sits = clamp((k - 0.77) / 0.23);
  if (sits > 0) {
    sitDown(stance, seated(seat), sits);
  }
  return stance;
}

/**
 * How far the passenger who paid has got with getting off, 0 to 1, as the last section comes up.
 */
export function departure({ x4 }: Frame): number {
  return clamp((x4 - 0.74) / 0.22);
}

/** The heading from the step at the back to the camera, as it stands for the last section. */
const TO_CAMERA = 5.23;

/** The rail of the door, on the kerb side. */
const RAIL: Hold = {
  at: vec(-2.8, 1.45, 0.34),
  fingers: vec(-0.62, 0.3, 0.72).normalize(),
  palm: vec(0.35, 0, 1).normalize(),
  curl: GRIP,
};

/** Up, with the palm to the camera. */
const HAND_UP: Hold = {
  at: vec(-3.05, 1.8, -0.13),
  fingers: vec(-0.08, 1, -0.1).normalize(),
  palm: vec(-0.87, 0, 0.49).normalize(),
  curl: 0.08,
};

/**
 * "Para po!" The passenger who paid gets up, walks out to the step at the back and turns to the
 * visitor with one hand up. `k`: 0 to 1, see `departure`.
 */
export function leaving(k: number): Stance {
  const { left, right } = seated(PAYER).feet;
  const footholds: Foothold[] = [
    footholdOf(left),
    footholdOf(right),
    { x: -2.53, y: FLOOR, z: 0.13, heading: 4.5 },
    { x: -2.8, y: STEP, z: -0.05, heading: 4.95 },
    { x: -2.79, y: STEP, z: 0.1, heading: 5.4 },
  ];
  // Both feet are on the ground in front of the seat at first, so this begins with step 1.
  const n = 1 + 3 * smoothstep(0.16, 0.82, k);
  const stance = walking(footholds, n, PAYER.passenger.size);

  // The roof is low at the back.
  const duck = bump(n - 2.95, 0.75);
  stance.bow += 0.4 * duck;
  stance.tilt += 0.12 * duck;
  stance.nod += 0.15 * duck;

  stance.gaze = lerp(stance.gaze, TO_CAMERA, smoothstep(3, 4, n));
  if (k < 0.36) {
    sitDown(stance, seated(PAYER), 1 - k / 0.36); // Getting up is sitting down backwards.
  }

  stance.hands.left = { ...RAIL, k: smoothstep(0.5, 0.85, k) };
  stance.hands.right = { ...HAND_UP, k: smoothstep(0.66, 1, k) };
  return stance;
}
