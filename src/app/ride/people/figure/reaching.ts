import { Quaternion, Vector3 } from 'three';
import { clamp, lerp, rad } from '../../maths';
import { vec } from '../../three-helpers';
import { ARM, JOINTS, SIGN, Side } from './body';
import type { Look } from './look';
import type { Hold, Stance } from './stance';
import { placeOn, trunkOf, wristOf } from './trunk';

/*
 * Turning to something, with a hand or with the eyes. Both change a stance that is already there.
 */

/**
 * Turns and leans the upper body just as far as a hand needs to get to a hold.
 * `k`: how far they go along with it, 0 to 1.
 */
export function reachFor(stance: Stance, look: Look, side: Side, hold: Hold, k: number): void {
  const { build, size } = look;
  const shoulder = placeOn(trunkOf(stance, look).chest, JOINTS[build][`${side} arm`]);
  const way = wristOf(hold, size).sub(shoulder);
  const distance = way.length();
  const missing = Math.min(0.3, Math.max(0, distance - ARM * 0.97 * size)) * k;
  if (missing === 0) {
    return;
  }
  stance.twist -= SIGN[side] * Math.min(0.45, missing * 2);

  const level = Math.hypot(way.x, way.z);
  const lean = Math.asin(Math.min(0.7, (missing * distance) / level / (0.34 * size)));
  const axis = vec(way.z, 0, -way.x).normalize();
  stance.sway.premultiply(new Quaternion().setFromAxisAngle(axis, lean));
}

/** How far a head turns to the side. */
const FAR = rad(75);

/**
 * Turns the head towards a place, and the shoulders a little. The legs stay.
 * `k`: how much they care, 0 to 1.
 */
export function watch(stance: Stance, look: Look, place: Vector3, k: number): void {
  if (k <= 0) {
    return;
  }
  const eyes = stance.hips.clone().add(vec(0, 0.6 * look.size, 0));
  const way = place.clone().sub(eyes);
  const aside = clamp(turnBetween(stance.heading, Math.atan2(way.x, way.z)), -FAR, FAR);
  const down = clamp(Math.atan2(-way.y, Math.hypot(way.x, way.z)), -0.3, 0.5);
  stance.twist += 0.25 * aside * k;
  stance.gaze = lerp(stance.gaze, stance.heading + aside, k);
  stance.nod = lerp(stance.nod, down, k);
}

/** The angle between two headings, the short way round. */
function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
