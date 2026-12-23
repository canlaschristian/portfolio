/*
 * The body that all shapes and all movements go by.
 *
 * Everything is modelled on one grown-up who stands upright, lets the arms hang and looks along +z,
 * so the left hand is on the +x side. The hip joints are at height 0. A "point on the body" is
 * always a point on that person, in metres. They are 1.4 m tall, which is what fits this jeepney.
 */

/** A point on the body: how far to the left, how high, and how far forward. */
export type Point = readonly [x: number, y: number, z: number];

export type Build = 'man' | 'woman';

export const SIDES = ['left', 'right'] as const;
export type Side = (typeof SIDES)[number];

/** Which way a side lies from the middle: the left one towards +x, the right one towards -x. */
export const SIGN: Readonly<Record<Side, 1 | -1>> = { left: 1, right: -1 };

/** How long the parts of the body are. */
export const BODY = {
  thigh: 0.345,
  shin: 0.335,
  /** From the ankle to the ground. */
  ankle: 0.06,
  upperArm: 0.235,
  forearm: 0.205,
  /** From the wrist to the middle of the palm, and to the knuckles. */
  palm: 0.055,
  knuckles: 0.05,
  /** From the middle of the body to a hip joint, and to a shoulder. */
  hip: 0.072,
  shoulder: { man: 0.14, woman: 0.123 },
} as const;

/** How high the hips are when somebody stands. */
export const STANDING = BODY.thigh + BODY.shin + BODY.ankle;

/** How far the wrist is from the shoulder when the arm is straight. */
export const ARM = BODY.upperArm + BODY.forearm;

const MIDDLE_BONES = ['hips', 'chest', 'nape', 'head'] as const;

/** There is one of these on each side. */
const LIMB_BONES = [
  'arm',
  'elbow',
  'forearm',
  'hand',
  'fingers',
  'lap',
  'thigh',
  'knee',
  'shin',
  'foot',
] as const;

/**
 * A bone turns around its joint and takes the part of the body around it along. Laps, knees and
 * elbows have a bone of their own, which turns half as far as the limb, so that nothing is pinched
 * when it bends.
 */
export type Bone = (typeof MIDDLE_BONES)[number] | `${Side} ${(typeof LIMB_BONES)[number]}`;

/** In the order in which they stand in the table; see `table.ts`. */
export const BONES: readonly Bone[] = [
  ...MIDDLE_BONES,
  ...LIMB_BONES.flatMap((bone) => SIDES.map((side) => `${side} ${bone}` as const)),
];

type Joints = Readonly<Record<Bone, Point>>;

/** Where the joint of every bone is on the body. */
export const JOINTS: Readonly<Record<Build, Joints>> = {
  man: jointsOf('man'),
  woman: jointsOf('woman'),
};

function jointsOf(build: Build): Joints {
  const shoulder = 0.366;
  const elbow = shoulder - BODY.upperArm;
  const wrist = elbow - BODY.forearm;
  const knee = -BODY.thigh;

  const joints: [Bone, Point][] = [
    ['hips', [0, 0, 0]],
    ['chest', [0, 0.05, 0]],
    ['nape', [0, 0.512, 0.008]],
    ['head', [0, 0.512, 0.008]],
  ];
  for (const side of SIDES) {
    const onArm = (height: number): Point => [SIGN[side] * BODY.shoulder[build], height, -0.004];
    const onLeg = (height: number): Point => [SIGN[side] * BODY.hip, height, 0];
    joints.push(
      [`${side} arm`, onArm(shoulder)],
      [`${side} elbow`, onArm(elbow)],
      [`${side} forearm`, onArm(elbow)],
      [`${side} hand`, onArm(wrist)],
      [`${side} fingers`, onArm(wrist - BODY.knuckles)],
      [`${side} lap`, onLeg(0)],
      [`${side} thigh`, onLeg(0)],
      [`${side} knee`, onLeg(knee)],
      [`${side} shin`, onLeg(knee)],
      [`${side} foot`, onLeg(knee - BODY.shin)],
    );
  }
  // The type system loses the names of the bones here. A test makes sure that none is missing.
  return Object.fromEntries(joints) as Joints;
}
