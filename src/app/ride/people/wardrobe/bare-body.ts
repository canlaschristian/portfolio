import type { BufferGeometry } from 'three';
import { Build, JOINTS, Point, SIDES, SIGN, Side } from '../figure/body';
import { Ring, skin, tube } from './modelling';
import { armBones, bind, handBones } from './rigging';

/*
 * Head, neck, arms and hands. They are the same for everybody, but a woman's neck and arms are
 * slimmer.
 */

export function bareBody(build: Build): BufferGeometry[] {
  const slim = build === 'man' ? 1 : 0.87;
  return [
    neck(slim),
    face(),
    nose(),
    ...SIDES.flatMap((side) => [
      ear(side),
      arm(side, build, slim),
      palmAndFingers(side, build),
      thumb(side, build),
    ]),
  ];
}

/**
 * A point on the head. `around`: the angle round it, 0 is the face. `down`: the angle from the
 * crown, half a turn is under the chin. `off`: how far off the skin, for the hair.
 */
export function skull(around: number, down: number, off = 0): Point {
  const up = Math.cos(down);
  const ahead = Math.cos(around);
  /** 0 on the upper half, 1 under the chin: the head gets narrower there. */
  const low = Math.max(0, -up);
  const round = Math.max(0, Math.sin(down)) ** (1 - 0.36 * low);
  const halfWidth = (0.0735 + off) * round * (1 - 0.2 * low * low);
  const depth = ahead > 0 ? (0.083 + off) * (1 - 0.05 * low) : (0.096 + off) * (1 - 0.42 * low);
  return [
    halfWidth * Math.sin(around),
    0.568 + up * ((up > 0 ? 0.104 : 0.095) + off),
    0.014 + depth * round * ahead + 0.012 * low,
  ];
}

function thinner(rings: readonly Ring[], by: number): Ring[] {
  return rings.map(([height, halfWidth, front = halfWidth, back = front]) => [
    height,
    halfWidth * by,
    front * by,
    back * by,
  ]);
}

function neck(slim: number): BufferGeometry {
  const rings: Ring[] = [
    [0.54, 0.036],
    [0.5, 0.0395],
    [0.467, 0.04],
    [0.427, 0.048, 0.044, 0.054],
  ];
  return bind(tube(thinner(rings, slim), 10), 'skin', 'nape');
}

function face(): BufferGeometry {
  const rings = 12;
  const shape = skin(18, rings, (angle, ring) => skull(angle, (Math.PI * ring) / (rings - 1)));
  return bind(shape, 'skin', 'head');
}

function nose(): BufferGeometry {
  const rings: Ring[] = [
    [0.015, 0.004, 0.002],
    [-0.004, 0.008, 0.007, 0.004],
    [-0.019, 0.0135, 0.0135, 0.006],
    [-0.031, 0],
  ];
  return bind(tube(rings, 6).translate(0, 0.56, 0.096), 'skin', 'head');
}

function ear(side: Side): BufferGeometry {
  const rings: Ring[] = [
    [0.026, 0],
    [0.019, 0.008, 0.013],
    [0.002, 0.011, 0.017],
    [-0.015, 0.008, 0.011],
    [-0.024, 0],
  ];
  const shape = tube(rings, 6)
    .rotateX(-0.2)
    .rotateY(SIGN[side] * 0.35)
    .translate(SIGN[side] * 0.0755, 0.558, 0.002);
  return bind(shape, 'skin', 'head');
}

/** From under the sleeve to the wrist. The heights count from the shoulder. */
function arm(side: Side, build: Build, slim: number): BufferGeometry {
  const rings: Ring[] = [
    [-0.09, 0.036],
    [-0.16, 0.0362],
    [-0.205, 0.035],
    [-0.235, 0.0345],
    [-0.27, 0.036],
    [-0.32, 0.0342],
    [-0.38, 0.0275],
    [-0.43, 0.0225],
    [-0.447, 0.02],
  ];
  const shape = tube(thinner(rings, slim), 9).translate(...JOINTS[build][`${side} arm`]);
  return bind(shape, 'arms', armBones(side));
}

/**
 * One flat shape, with the palm to the body. The heights count from the wrist, as for the thumb.
 */
function palmAndFingers(side: Side, build: Build): BufferGeometry {
  const rings: Ring[] = [
    [0.02, 0.014, 0.015],
    [0, 0.0165, 0.0205],
    [-0.02, 0.0165, 0.03, 0.028],
    [-0.05, 0.0155, 0.035, 0.033],
    [-0.085, 0.0125, 0.034, 0.032],
    [-0.117, 0.008, 0.025, 0.025],
    [-0.127, 0],
  ];
  const shape = tube(rings, 8, 2.6).translate(...JOINTS[build][`${side} hand`]);
  return bind(shape, 'skin', handBones(side));
}

/** In front of the hand, and pointing forward. */
function thumb(side: Side, build: Build): BufferGeometry {
  const rings: Ring[] = [
    [0.014, 0],
    [0.006, 0.0095],
    [-0.026, 0.0105],
    [-0.04, 0.008],
    [-0.046, 0],
  ];
  const shape = tube(rings, 5)
    .rotateX(-0.7)
    .translate(-SIGN[side] * 0.003, -0.026, 0.028)
    .translate(...JOINTS[build][`${side} hand`]);
  return bind(shape, 'skin', `${side} hand`);
}
