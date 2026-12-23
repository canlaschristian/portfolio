import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bump, lerp, smoothstep } from '../../maths';
import { CurvePoint, curve } from '../curves';
import type { Point } from '../figure/body';
import { skull } from './bare-body';
import { FULL_TURN, Ring, lyingTube, skin, tube } from './modelling';
import { bind, locks } from './rigging';

/*
 * Hair is a shell over the skull. A haircut has a line, which is the lower edge of the hair, and a
 * lift, which is how far it stands off the head.
 *
 * `around` is the angle round the head: 0 is the face, half a turn is the neck, and + is to the
 * left.
 */

/** How far down the hair goes, as an angle from the crown. */
type Line = (around: number) => number;

/** How far the hair stands off the head. `part`: 0 at the crown, 1 at the edge. */
type Lift = (around: number, part: number) => number;

/** Short at the sides, fuller on top. */
export function crop(): BufferGeometry {
  const lift: Lift = (around, part) => {
    const top = lerp(0.02, 0.005, part ** 1.3);
    const front = 0.011 * bump(around - 0.2, 0.6) * smoothstep(0.4, 0.9, part);
    return (top + front) * closeSides(around, part);
  };
  return bind(shell(EARS_FREE, lift), 'hair', 'head');
}

/** Longer on top, with a parting on one side and swept over the forehead. */
export function sweep(): BufferGeometry {
  const line: Line = (around) => EARS_FREE(around) + 0.16 * bump(around + 0.3, 0.45);
  const lift: Lift = (around, part) => {
    const top = lerp(0.026, 0.006, part ** 2);
    const front = 0.014 * bump(around + 0.25, 0.7) * smoothstep(0.3, 0.8, part);
    const parting = 0.013 * bump(around - 0.62, 0.1) * smoothstep(0.15, 0.4, part);
    return (top + front - parting) * closeSides(around, part);
  };
  return bind(shell(line, lift, 28), 'hair', 'head');
}

/** Down over the shoulder blades, parted in the middle. */
export function long(): BufferGeometry {
  const line = sameOnBothSides([
    [0, 0.84],
    [0.42, 0.98],
    [0.75, 1.62],
    [1, 2.35],
    [1.35, 2.9],
    [1.8, 3.1],
    [2.3, 4],
    [Math.PI, 4.1],
  ]);
  const lift: Lift = (around, part) =>
    0.012 +
    0.006 * smoothstep(0.6, 2, Math.abs(around)) +
    0.009 * bump(Math.abs(around) - 1.5, 0.5) -
    0.006 * part -
    0.008 * bump(around, 0.12); // The parting.
  return bind(shell(line, lift), 'hair', locks);
}

/** To the chin, turned in at the ends, with a fringe. */
export function bob(): BufferGeometry {
  const line = sameOnBothSides([
    [0, 1.2],
    [0.55, 1.22],
    [0.74, 1.75],
    [0.92, 2.42],
    [Math.PI, 2.62],
  ]);
  const lift: Lift = (around, part) =>
    0.013 +
    0.012 * Math.sin(Math.PI * Math.min(1, part * 1.1)) * smoothstep(0.5, 1.4, Math.abs(around));
  return bind(shell(line, lift), 'hair', locks);
}

/** Pulled back, with a knot or a tail: whichever is given the colour of the hair. */
export function tied(): BufferGeometry {
  const line = sameOnBothSides([
    [0, 0.84],
    [0.5, 0.92],
    [1, 1.24],
    [1.3, 1.5],
    [1.55, 1.24],
    [1.9, 1.36],
    [2.35, 1.86],
    [Math.PI, 2.02],
  ]);
  const lift: Lift = (_around, part) => lerp(0.009, 0.004, part);
  const r = 0.036;
  const ball: Ring[] = [
    [r, 0],
    [r * 0.7, r * 0.71],
    [0, r],
    [-r * 0.7, r * 0.71],
    [-r, 0],
  ];
  const tail: Ring[] = [
    [0.024, 0],
    [0.016, 0.016],
    [0, 0.014],
    [-0.02, 0.024],
    [-0.07, 0.029, 0.024],
    [-0.13, 0.026, 0.02],
    [-0.19, 0.017, 0.013],
    [-0.215, 0],
  ];
  return mergeGeometries([
    bind(shell(line, lift), 'hair', 'head'),
    bind(tube(ball, 10).scale(1, 0.92, 0.85).translate(0, 0.624, -0.104), 'bun', 'head'),
    bind(tube(tail, 9).rotateX(0.1).translate(0, 0.6, -0.104), 'tail', locks),
  ]);
}

/** A baseball cap, with short hair under it. */
export function cap(): BufferGeometry {
  const edge = sameOnBothSides([
    [0, 1.14],
    [1.2, 1.24],
    [2.4, 1.38],
    [Math.PI, 1.4],
  ]);
  const crown = shell(edge, (_around, part) => 0.02 - 0.005 * part, 18, 6);
  const hair = shell(EARS_FREE, () => 0.006, 18, 6);
  return mergeGeometries([
    bind(crown, 'cap', 'head'),
    bind(visor().translate(0, 0.618, 0.02), 'cap', 'head'),
    bind(hair, 'hair', 'head'),
  ]);
}

/** The visor of a cap, from the forehead to its tip. */
function visor(): BufferGeometry {
  const rings: Ring[] = [
    [0.05, 0.066, 0.004, 0.004],
    [0.09, 0.068, 0.004, 0.003],
    [0.12, 0.058, 0.004, 0.003],
    [0.142, 0.036, 0.004, 0.003],
    [0.152, 0, 0.003, 0.002],
  ];
  const shape = lyingTube(rings, 10, 2.6);
  // Bent down at the sides, as they are, and a little towards the tip.
  const position = shape.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const sides = 5 * position.getX(i) ** 2;
    const tip = 0.12 * (position.getZ(i) - 0.05);
    position.setY(i, position.getY(i) - sides - tip);
  }
  shape.computeVertexNormals();
  return shape;
}

function sameOnBothSides(points: readonly CurvePoint[]): Line {
  return (around) => curve(points, Math.abs(around));
}

/** Short hair: over the ears it goes up in an arch. */
const EARS_FREE = sameOnBothSides([
  [0, 0.88],
  [0.5, 0.94],
  [0.95, 1.16],
  [1.2, 1.72],
  [1.4, 1.7],
  [1.58, 1.28],
  [1.85, 1.34],
  [2.25, 1.86],
  [2.7, 2.14],
  [Math.PI, 2.18],
]);

/** How much of the lift is left where hair is cut shorter, round the ears. */
function closeSides(around: number, part: number): number {
  return 1 - 0.6 * bump(Math.abs(around) - 1.45, 0.55) * smoothstep(0.35, 0.75, part);
}

function shell(line: Line, lift: Lift, sides = 24, rings = 10): BufferGeometry {
  // Two more rings turn in at the edge and go up again on the inside, so that nobody looks into it.
  return skin(sides, rings + 2, (angle, ring) => {
    const around = angle > Math.PI ? angle - FULL_TURN : angle;
    const edge = line(around);
    if (ring < rings) {
      const part = ring / (rings - 1);
      return hairAt(around, edge * part, lift(around, part));
    }
    return ring === rings
      ? hairAt(around, edge, -0.004)
      : hairAt(around, Math.min(edge, HANG), edge > HANG ? -0.016 : -0.004);
  });
}

/** Below this, a little under the ears, long hair no longer follows the skull but hangs. */
const HANG = 1.7;

/** A point of the hair. `down`: the angle from the crown. `off`: how far off the head. */
function hairAt(around: number, down: number, off: number): Point {
  const [x, y, z] = skull(around, Math.min(down, HANG), off);
  const hanging = Math.max(0, down - HANG);
  return [x * (1 - 0.06 * hanging), y - 0.1 * hanging, z < 0 ? z - 0.013 * hanging : z];
}
