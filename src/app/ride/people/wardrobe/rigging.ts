import { BufferAttribute, BufferGeometry } from 'three';
import { smoothstep } from '../../maths';
import { BONES, Bone, JOINTS, Side } from '../figure/body';
import { SLOTS, Slot } from '../figure/look';

/*
 * Which bones move which points of a shape, and which colour it gets. Every point carries four
 * numbers for that, `aRig`. The graphics card uses them to look things up in the table; see
 * `figure/table.ts`.
 */

/** A point follows two bones. `share`: how much the second one counts, 0 to 1. */
export type Rig = readonly [first: Bone, second: Bone, share: number];

/** Finds the rig for a point on the body. */
export type Rigging = (x: number, y: number, z: number) => Rig;

/** Gives a shape its slot for a colour, and its bones: a single one, or a rule for every point. */
export function bind(shape: BufferGeometry, slot: Slot, bones: Bone | Rigging): BufferGeometry {
  const position = shape.getAttribute('position');
  const rigs = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    const [first, second, share] =
      typeof bones === 'string'
        ? [bones, bones, 0]
        : bones(position.getX(i), position.getY(i), position.getZ(i));
    rigs.set([BONES.indexOf(first), BONES.indexOf(second), share, SLOTS.indexOf(slot)], i * 4);
  }
  shape.setAttribute('aRig', new BufferAttribute(rigs, 4));
  return shape;
}

/** A back bends in a curve, and the hem of a shirt gives way to the legs. */
export const spine: Rigging = (x, y, z) => {
  if (y > 0.02 || z < 0) {
    return ['hips', 'chest', smoothstep(0.02, 0.2, y)];
  }
  if (Math.abs(x) < 0.03) {
    return ['left lap', 'right lap', 0.5];
  }
  return ['hips', x > 0 ? 'left lap' : 'right lap', 0.7 * smoothstep(0, 0.06, z)];
};

/** Long hair stays on the shoulders when the head turns. */
export const locks: Rigging = (_x, y) => ['head', 'nape', 0.92 * smoothstep(0.5, 0.38, y)];

/** The left half of a skirt follows the left leg, and the right half the right one. */
export const drape: Rigging = (x, y) => {
  const side = x > 0 ? 'left' : 'right';
  if (y > -0.05) {
    return ['hips', `${side} lap`, smoothstep(0.03, -0.05, y)];
  }
  if (y > -0.12) {
    return [`${side} lap`, `${side} thigh`, smoothstep(-0.05, -0.12, y)];
  }
  return ['right thigh', 'left thigh', smoothstep(-0.05, 0.05, x)];
};

/**
 * Limbs bend like a hose: softly, over the length `zone` above and below the joint at this height.
 */
function hose(upper: Bone, joint: Bone, lower: Bone, height: number, zone: number): Rigging {
  return (_x, y) =>
    y > height
      ? [upper, joint, smoothstep(height + zone, height, y)]
      : [joint, lower, smoothstep(height, height - zone, y)];
}

// The heights of these joints are the same for a man and a woman.
const [, ELBOW] = JOINTS.man['left elbow'];
const [, WRIST] = JOINTS.man['left hand'];
const [, KNEE] = JOINTS.man['left knee'];

export function armBones(side: Side): Rigging {
  const arm = hose(`${side} arm`, `${side} elbow`, `${side} forearm`, ELBOW, 0.045);
  return (x, y, z) =>
    y < WRIST + 0.02
      ? [`${side} forearm`, `${side} hand`, smoothstep(WRIST + 0.02, WRIST - 0.005, y)]
      : arm(x, y, z);
}

export function handBones(side: Side): Rigging {
  return (_x, y) => [`${side} hand`, `${side} fingers`, smoothstep(WRIST - 0.035, WRIST - 0.07, y)];
}

export function legBones(side: Side): Rigging {
  return hose(`${side} thigh`, `${side} knee`, `${side} shin`, KNEE, 0.06);
}
