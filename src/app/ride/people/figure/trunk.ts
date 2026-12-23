import { Matrix4, Quaternion, Vector3 } from 'three';
import { vec } from '../../three-helpers';
import { BODY, JOINTS, Point } from './body';
import type { Look } from './look';
import { Hold, Stance, turned } from './stance';

/*
 * Hips and upper body, and how points on the body get to their places.
 *
 * A `Matrix4` is a turn, a size and a place in one. Applied to a point on the body, it gives the
 * place where that point is now.
 */

export interface Trunk {
  /** For every point that goes with the hips, and for every point that goes with the upper body. */
  readonly hips: Matrix4;
  readonly chest: Matrix4;
  /** How the upper body is turned. */
  readonly spin: Quaternion;
}

export function trunkOf(stance: Stance, { build, size }: Look): Trunk {
  const waist = JOINTS[build].chest;
  const hips = placed(stance.hips, turned(stance.heading, stance.tilt), size);
  const spin = stance.sway
    .clone()
    .multiply(turned(stance.heading + stance.twist, stance.tilt + stance.bow));
  const chest = aroundJoint(placed(placeOn(hips, waist), spin, size), waist);
  return { hips, chest, spin };
}

/** The place where a point on the body is now. */
export function placeOn(part: Matrix4, [x, y, z]: Point): Vector3 {
  return vec(x, y, z).applyMatrix4(part);
}

/** The matrix that gives something its size, turns it, and brings it to a place. */
export function placed(at: Vector3, turn: Quaternion, size: number): Matrix4 {
  return new Matrix4().compose(at, turn, vec(size, size, size));
}

/**
 * The same for a bone, which turns around its joint and not around the middle of the body.
 * `matrix`: the turn, the size and the place of the joint. `joint`: where that is on the body.
 */
export function aroundJoint(matrix: Matrix4, [x, y, z]: Point): Matrix4 {
  return matrix.clone().multiply(new Matrix4().makeTranslation(-x, -y, -z));
}

/** Where the wrist is when the palm is where a hold wants it. */
export function wristOf(hold: Hold, size: number): Vector3 {
  return hold.at.clone().addScaledVector(hold.fingers, -BODY.palm * size);
}
