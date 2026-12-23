import { Matrix4, Quaternion, Vector3 } from 'three';
import { vec } from '../../three-helpers';
import { ARM, BODY, Bone, JOINTS, SIDES, SIGN, Side } from './body';
import { idleHand } from './idle-hands';
import { Limb, bend, halfway, jointAt, turnTowards } from './limb';
import type { Look } from './look';
import { Hold, Stance, X_AXIS, Y_AXIS, blendHolds, turned } from './stance';
import { Trunk, aroundJoint, placeOn, placed, trunkOf, wristOf } from './trunk';

/* From a stance to the bones. Knees and elbows follow from where the feet and the hands are. */

/** Where every bone is now: its matrix takes a point on the body to its place. */
export type Skeleton = ReadonlyMap<Bone, Matrix4>;

/** A bone and the matrix of its joint. */
type Joint = readonly [bone: Bone, matrix: Matrix4];

export function skeletonOf(stance: Stance, look: Look): Skeleton {
  const trunk = trunkOf(stance, look);
  const joints = headAndNape(stance, look, trunk);
  for (const side of SIDES) {
    const leg = legOf(side, stance, look, trunk);
    joints.push(...legJoints(side, leg, stance, look));
    joints.push(...armJoints(side, leg, stance, look, trunk));
  }
  return new Map([
    ['hips', trunk.hips],
    ['chest', trunk.chest],
    ...joints.map(([bone, matrix]): Joint => [bone, aroundJoint(matrix, JOINTS[look.build][bone])]),
  ]);
}

function headAndNape(stance: Stance, { build, size }: Look, trunk: Trunk): Joint[] {
  const neck = placeOn(trunk.chest, JOINTS[build].nape);
  // The head sways only half as far as the upper body.
  const gaze = new Quaternion().slerp(stance.sway, 0.5).multiply(turned(stance.gaze, stance.nod));
  return [
    ['nape', placed(neck, trunk.spin, size)],
    ['head', placed(neck, gaze, size)],
  ];
}

function legOf(side: Side, stance: Stance, look: Look, trunk: Trunk): Limb {
  const { build, size } = look;
  const { at, pitch } = stance.feet[side];
  const hip = placeOn(trunk.hips, JOINTS[build][`${side} thigh`]);
  // On the toes or on the heel, the ankle is a little higher.
  const lift = 0.1 * Math.sin(Math.abs(pitch));
  const ankle = at.clone().add(vec(0, (BODY.ankle + lift) * size, 0));
  // The knees go forward, and a little apart.
  const apart = look.wears.includes('skirt') ? 0 : 0.1 * (1 + stance.seated);
  const forward = vec(SIGN[side] * apart, 0, 1).applyAxisAngle(Y_AXIS, stance.heading);
  return bend(hip, ankle, BODY.thigh * size, BODY.shin * size, forward);
}

function legJoints(side: Side, leg: Limb, stance: Stance, { size }: Look): Joint[] {
  const { start, joint, end, hinge, upper, lower } = leg;
  const foot = stance.feet[side];

  // The lap turns half as far as the thigh, so its directions lie between those of the hips and
  // those of the thigh. The last line brings them back to a right angle.
  const hipsUp = Y_AXIS.clone().applyQuaternion(turned(stance.heading, stance.tilt));
  const hipsAcross = X_AXIS.clone().applyAxisAngle(Y_AXIS, stance.heading);
  const lapUp = halfway(hipsUp, upper);
  const lapAcross = halfway(hipsAcross, hinge);
  lapAcross.addScaledVector(lapUp, -lapAcross.dot(lapUp)).normalize();

  return [
    [`${side} lap`, jointAt(start, lapAcross, lapUp, size)],
    [`${side} thigh`, jointAt(start, hinge, upper, size)],
    [`${side} knee`, jointAt(joint, hinge, halfway(upper, lower), size)],
    [`${side} shin`, jointAt(joint, hinge, lower, size)],
    [`${side} foot`, placed(end, turned(foot.heading, foot.pitch), size)],
  ];
}

function armJoints(side: Side, leg: Limb, stance: Stance, look: Look, trunk: Trunk): Joint[] {
  const { size } = look;
  const idle = idleHand(side, look, stance, trunk, leg);
  const task = stance.hands[side];
  const hold = task ? blendHolds(idle, task, task.k) : idle;

  const { start, joint, end, hinge, upper, lower } = armOf(side, hold, look, trunk);
  const across = hinge.clone().negate(); // Elbows bend the other way than knees.
  return [
    [`${side} arm`, jointAt(start, across, upper, size)],
    [`${side} elbow`, jointAt(joint, across, halfway(upper, lower), size)],
    [`${side} forearm`, jointAt(joint, across, lower, size)],
    ...handJoints(side, end, hold, size),
  ];
}

/** How far a shoulder goes along when an arm is stretched out. */
const SHRUG = 0.05;

function armOf(side: Side, hold: Hold, { build, size }: Look, trunk: Trunk): Limb {
  const shoulder = placeOn(trunk.chest, JOINTS[build][`${side} arm`]);
  const wrist = wristOf(hold, size);
  const way = wrist.clone().sub(shoulder);
  const missing = way.length() - ARM * size;
  if (missing > 0) {
    shoulder.addScaledVector(way.normalize(), Math.min(missing, SHRUG * size));
  }
  const downAndBack = vec(SIGN[side] * 0.35, -0.6, -0.6).applyQuaternion(trunk.spin);
  return bend(shoulder, wrist, BODY.upperArm * size, BODY.forearm * size, downAndBack);
}

function handJoints(side: Side, wrist: Vector3, hold: Hold, size: number): Joint[] {
  // Three directions at right angles: back along the fingers, across the hand, and through it.
  const back = hold.fingers.clone().negate();
  const across = vec(0, 0, 0)
    .crossVectors(hold.palm.clone().multiplyScalar(-SIGN[side]), back)
    .normalize();
  const through = vec(0, 0, 0).crossVectors(back, across);

  const knuckles = wrist.clone().addScaledVector(back, -BODY.knuckles * size);
  const curl = -SIGN[side] * hold.curl;
  return [
    [`${side} hand`, jointAt(wrist, through, back, size)],
    [
      `${side} fingers`,
      jointAt(knuckles, turnTowards(through, back, curl), turnTowards(back, through, -curl), size),
    ],
  ];
}
