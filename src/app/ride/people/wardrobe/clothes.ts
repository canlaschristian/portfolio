import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Build, JOINTS, SIDES } from '../figure/body';
import { bareBody } from './bare-body';
import { Ring, lyingTube, tube } from './modelling';
import { bind, drape, legBones, spine } from './rigging';

/*
 * What everybody wears: a T-shirt or a blouse, trousers or a skirt, and shoes.
 *
 * Each table is a tube, ring by ring from the top to the bottom: height, half the width, front,
 * back. The last rings of a sleeve, a hem or a trouser leg go up again on the inside, so that
 * nobody looks into an empty tube.
 */

interface Shirt {
  readonly body: readonly Ring[];
  /** The heights count from the shoulder. */
  readonly sleeve: readonly Ring[];
}

// prettier-ignore
const SHIRTS: Readonly<Record<Build, Shirt>> = {
  man: {
    body: [
      [0.456, 0.048, 0.044, 0.057], [0.449, 0.058, 0.048, 0.063], [0.44, 0.085, 0.053, 0.069],
      [0.43, 0.112, 0.06, 0.076], [0.416, 0.137, 0.069, 0.082], [0.39, 0.154, 0.084, 0.09],
      [0.345, 0.157, 0.099, 0.097], [0.28, 0.149, 0.11, 0.097], [0.2, 0.139, 0.11, 0.089],
      [0.13, 0.136, 0.107, 0.088], [0.06, 0.14, 0.11, 0.098], [-0.03, 0.146, 0.117, 0.11],
      [-0.037, 0.14, 0.11, 0.103], [-0.015, 0.128, 0.088, 0.09],
    ],
    sleeve: [
      [0.039, 0], [0.035, 0.021, 0.03], [0.023, 0.036, 0.047], [0, 0.0445, 0.053],
      [-0.05, 0.047, 0.05], [-0.138, 0.05], [-0.142, 0.0445], [-0.125, 0.037],
    ],
  },
  woman: {
    body: [
      [0.452, 0.046, 0.042, 0.055], [0.445, 0.055, 0.045, 0.06], [0.435, 0.078, 0.049, 0.066],
      [0.423, 0.102, 0.056, 0.072], [0.408, 0.122, 0.065, 0.078], [0.38, 0.135, 0.08, 0.084],
      [0.34, 0.135, 0.097, 0.087], [0.285, 0.127, 0.113, 0.085], [0.24, 0.118, 0.11, 0.078],
      [0.17, 0.11, 0.095, 0.075], [0.09, 0.12, 0.101, 0.088], [-0.025, 0.141, 0.114, 0.108],
      [-0.032, 0.135, 0.107, 0.101], [-0.01, 0.122, 0.085, 0.088],
    ],
    sleeve: [
      [0.034, 0], [0.03, 0.018, 0.026], [0.02, 0.031, 0.041], [0, 0.0385, 0.046],
      [-0.04, 0.041, 0.043], [-0.108, 0.0435], [-0.112, 0.038], [-0.095, 0.032],
    ],
  },
};

/** The upper body: a shirt with head, neck and arms. */
export function shirt(build: Build): BufferGeometry {
  const { body, sleeve } = SHIRTS[build];
  return mergeGeometries([
    bind(tube(body, 18, 2.5), 'top', spine),
    ...bareBody(build),
    ...SIDES.map((side) => {
      const shape = tube(sleeve, 11).translate(...JOINTS[build][`${side} arm`]);
      return bind(shape, 'top', `${side} arm`);
    }),
  ]);
}

export function trousers(): BufferGeometry {
  // prettier-ignore
  const seat: Ring[] = [
    [0.06, 0.1, 0.07, 0.07], [0.02, 0.122, 0.08, 0.083], [-0.03, 0.128, 0.071, 0.088],
    [-0.06, 0.127, 0.063, 0.092], [-0.088, 0.095, 0.046, 0.07], [-0.1, 0],
  ];
  // prettier-ignore
  const leg: Ring[] = [
    [0.055, 0], [0.043, 0.038], [0.016, 0.059, 0.056], [-0.03, 0.066, 0.061], [-0.12, 0.066],
    [-0.22, 0.06], [-0.3, 0.0555], [-0.345, 0.055], [-0.39, 0.0545], [-0.47, 0.0515],
    [-0.58, 0.0485], [-0.665, 0.0505], [-0.669, 0.044], [-0.64, 0.035],
  ];
  return mergeGeometries([
    bind(tube(seat, 14, 2.3), 'legs', 'hips'),
    ...shoes(),
    ...SIDES.map((side) => {
      const shape = tube(leg, 11).translate(...JOINTS.man[`${side} thigh`]);
      return bind(shape, 'legs', legBones(side));
    }),
  ]);
}

/** A skirt to the knee, with bare legs under it. */
export function skirt(): BufferGeometry {
  // prettier-ignore
  const cloth: Ring[] = [
    [0.06, 0.095, 0.07, 0.07], [0.03, 0.115, 0.08, 0.08], [-0.01, 0.128, 0.088, 0.09],
    [-0.048, 0.136, 0.096, 0.097], [-0.07, 0.147, 0.1, 0.104], [-0.13, 0.15, 0.1, 0.1],
    [-0.22, 0.148, 0.096, 0.092], [-0.33, 0.146, 0.092, 0.088], [-0.337, 0.138, 0.084, 0.08],
    [-0.31, 0.06, 0.05, 0.05],
  ];
  // prettier-ignore
  const calf: Ring[] = [
    [-0.29, 0], [-0.31, 0.03], [-0.345, 0.045], [-0.4, 0.045, 0.04, 0.05],
    [-0.46, 0.044, 0.037, 0.054], [-0.56, 0.034, 0.031, 0.037], [-0.65, 0.027], [-0.7, 0.026],
  ];
  return mergeGeometries([
    bind(tube(cloth, 18, 2.6), 'legs', drape),
    ...shoes(),
    ...SIDES.map((side) => {
      const shape = tube(calf, 9).translate(...JOINTS.man[`${side} thigh`]);
      return bind(shape, 'skin', legBones(side));
    }),
  ]);
}

/**
 * A pair of shoes. These rings go from the heel to the toe: how far forward of the ankle, half the
 * width, and how far down and up.
 */
function shoes(): BufferGeometry[] {
  // prettier-ignore
  const upper: Ring[] = [
    [-0.058, 0, 0.05, 0.005], [-0.05, 0.028, 0.053, 0.02], [-0.012, 0.036, 0.053, 0.022],
    [0.045, 0.04, 0.053, -0.006], [0.1, 0.042, 0.053, -0.022], [0.133, 0.028, 0.053, -0.03],
    [0.147, 0, 0.05, -0.036],
  ];
  // prettier-ignore
  const sole: Ring[] = [
    [-0.066, 0, 0.06, -0.046], [-0.056, 0.028, 0.061, -0.045], [0, 0.039, 0.061, -0.045],
    [0.1, 0.045, 0.061, -0.045], [0.14, 0.028, 0.061, -0.045], [0.154, 0, 0.06, -0.047],
  ];
  return SIDES.flatMap((side) => {
    const ankle = JOINTS.man[`${side} foot`];
    return [
      bind(lyingTube(upper, 9, 2.4).translate(...ankle), 'shoes', `${side} foot`),
      bind(lyingTube(sole, 8, 5).translate(...ankle), 'soles', `${side} foot`),
    ];
  });
}
