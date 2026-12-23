import { Matrix4, Vector3 } from 'three';
import { vec } from '../../three-helpers';

/* Arms and legs: two parts of a known length with a joint between them, the elbow or the knee. */

export interface Limb {
  /** The shoulder or the hip, the elbow or the knee, and the wrist or the ankle. */
  readonly start: Vector3;
  readonly joint: Vector3;
  readonly end: Vector3;
  /** The axis that the joint turns around. */
  readonly hinge: Vector3;
  /** The directions of the two parts, from their lower end to the upper one. */
  readonly upper: Vector3;
  readonly lower: Vector3;
}

/**
 * Bends a limb so that it reaches from `start` to `target`. The joint goes to the side of
 * `towards`. The limb stops short when the target is too far away.
 */
export function bend(
  start: Vector3,
  target: Vector3,
  upperLength: number,
  lowerLength: number,
  towards: Vector3,
): Limb {
  const line = vec(0, 0, 0).subVectors(target, start);
  const reach = Math.min(line.length(), (upperLength + lowerLength) * 0.998);
  line.normalize();

  // The three sides of this triangle are known. So the joint lies this far along the line, and this
  // far beside it.
  const along =
    (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
  const beside = Math.sqrt(Math.max(0, upperLength * upperLength - along * along));
  const side = towards.clone().addScaledVector(line, -towards.dot(line)).normalize();

  const joint = start.clone().addScaledVector(line, along).addScaledVector(side, beside);
  const end = start.clone().addScaledVector(line, reach);
  return {
    start,
    joint,
    end,
    hinge: vec(0, 0, 0).crossVectors(side, line),
    upper: vec(0, 0, 0).subVectors(start, joint).normalize(),
    lower: vec(0, 0, 0).subVectors(joint, end).normalize(),
  };
}

/**
 * The matrix of a joint. `across`: its axis from side to side. `up`: the direction back along the
 * limb.
 */
export function jointAt(at: Vector3, across: Vector3, up: Vector3, size: number): Matrix4 {
  const forward = vec(0, 0, 0).crossVectors(across, up);
  return new Matrix4()
    .makeBasis(across, up, forward)
    .scale(vec(size, size, size))
    .setPosition(at);
}

/** The direction in the middle between two others. */
export function halfway(a: Vector3, b: Vector3): Vector3 {
  return vec(0, 0, 0).addVectors(a, b).normalize();
}

/** Turns a direction by an angle towards another one, which is at a right angle to it. */
export function turnTowards(direction: Vector3, other: Vector3, angle: number): Vector3 {
  return direction.clone().multiplyScalar(Math.cos(angle)).addScaledVector(other, Math.sin(angle));
}
