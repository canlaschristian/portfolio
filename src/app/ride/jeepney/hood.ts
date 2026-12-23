import { BufferGeometry, ExtrudeGeometry, Vector2 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, Point, QUARTER_TURN, SIDES, outline, smoothed } from './kit';
import type { Materials } from './materials';

/* The hood, and what stands on it: the golden horses, and two rows of little mirrors. */

/** How far it slopes down to the front, in radians. */
const SLOPE = -0.044;

/** The five horses: where the tail of each is along the jeepney, and where it stands across it. */
const HORSES = [
  { x: 2.3, z: 0 },
  { x: 2.05, z: 0.17 },
  { x: 2.05, z: -0.17 },
  { x: 1.78, z: 0.25 },
  { x: 1.78, z: -0.25 },
];

/** A horse in full gallop, seen from its right-hand side, starting at the tail. 1 is 40 cm. */
// prettier-ignore
const HORSE: readonly Point[] = [
  [-0.02, 0.42], [0.06, 0.505], [0.14, 0.535], [0.26, 0.555], [0.38, 0.525], [0.5, 0.515],
  [0.58, 0.56], [0.66, 0.67], [0.735, 0.77], [0.79, 0.82], [0.812, 0.885], [0.845, 0.815],
  [0.9, 0.735], [0.957, 0.655], [0.95, 0.615], [0.908, 0.605], [0.86, 0.648], [0.815, 0.655],
  [0.785, 0.575], [0.768, 0.5], [0.77, 0.44], [0.81, 0.412], [0.9, 0.43], [0.968, 0.37],
  [0.992, 0.312], [0.955, 0.302], [0.922, 0.358], [0.88, 0.377], [0.8, 0.345], [0.768, 0.335],
  [0.803, 0.268], [0.782, 0.2], [0.752, 0.168], [0.733, 0.195], [0.745, 0.258], [0.7, 0.322],
  [0.62, 0.333], [0.5, 0.34], [0.42, 0.355], [0.398, 0.3], [0.34, 0.238], [0.262, 0.222],
  [0.2, 0.13], [0.152, 0.083], [0.123, 0.11], [0.165, 0.16], [0.208, 0.252], [0.215, 0.3],
  [0.13, 0.268], [0.05, 0.19], [0, 0.158], [-0.018, 0.19], [0.03, 0.228], [0.092, 0.312],
  [0.133, 0.385], [0.128, 0.455], [0.05, 0.452],
];

/** The profile of a little mirror, from the middle of the glass to the back: radius, height. */
// prettier-ignore
const MIRROR: readonly Point[] = [
  [0, 0.02], [0.028, 0.018], [0.047, 0.01], [0.053, 0.005], [0.057, 0.01],
  [0.065, 0.009], [0.067, 0], [0.06, -0.012], [0.028, -0.026], [0, -0.03],
];

/** The hood itself, with painted stripes on top and louvres in its sides. */
export function addHood(kit: Kit, { steel, chrome, cobalt, yellow, red }: Materials): void {
  kit.add(steel, modelHood().translate(2.1, 0.98, 0));

  const lying = { turn: [0, 0, SLOPE], round: 0.005 } as const;
  kit.box(cobalt, [1.05, 0.012, 0.34], [2.1, 1.241, 0], lying);
  for (const z of [0.2, -0.2]) {
    kit.box(yellow, [1.05, 0.013, 0.03], [2.1, 1.241, z], lying);
  }
  for (const z of [0.25, -0.25]) {
    kit.box(red, [1.05, 0.013, 0.03], [2.1, 1.241, z], lying);
  }

  for (const side of SIDES) {
    for (let i = 0; i < 6; i++) {
      kit.box(chrome, [0.03, 0.2, 0.012], [1.76 + i * 0.1, 1.02, side * (0.546 - i * 0.0095)], {
        turn: [0, side * 0.09, -0.25],
        round: 0.005,
      });
    }
  }
}

/** A box with rounded edges that gets narrower and lower towards the front. */
function modelHood(): BufferGeometry {
  const length = 1.14;
  const hood = new RoundedBoxGeometry(length, 0.56, 0.98, 4, 0.06);
  const corners = hood.getAttribute('position');
  for (let i = 0; i < corners.count; i++) {
    const forward = (corners.getX(i) + length / 2) / length; // 0 at the windscreen, 1 at the grille
    corners.setZ(i, corners.getZ(i) * (1.14 - 0.2 * forward));
    if (corners.getY(i) > 0) {
      corners.setY(i, corners.getY(i) - 0.05 * forward);
    }
  }
  return smoothed(hood);
}

export function addHorses(kit: Kit, { gold }: Materials): void {
  const horse = modelHorse();
  for (const { x, z } of HORSES) {
    const y = 1.24 + (x - 2.2) * SLOPE;
    kit.add(gold, horse.clone().translate(x + 0.18, y, z));
  }
}

/** One horse on its foot plate, as steep as the hood. */
function modelHorse(): BufferGeometry {
  const [start, ...others] = HORSE.map(([x, y]) => new Vector2(x * 0.4, y * 0.4));
  const shape = outline((pen) => {
    pen.moveTo(start.x, start.y);
    pen.splineThru([...others, start]);
  });
  const body = new ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const footPlate = new RoundedBoxGeometry(0.34, 0.026, 0.09, 1, 0.012);
  return mergeGeometries([smoothed(body).translate(-0.18, 0, -0.015), footPlate])
    .scale(0.9, 0.9, 0.9)
    .rotateZ(SLOPE);
}

/** Four along each edge of the hood, looking to the front and a little to the side. */
export function addHoodMirrors(kit: Kit, { chrome }: Materials): void {
  for (const side of SIDES) {
    for (let i = 0; i < 4; i++) {
      const x = 2.56 - i * 0.185;
      const y = 1.225 + i * 0.008;
      const z = side * (0.41 + i * 0.021);
      kit.cylinder(chrome, 0.007, 0.07, [x, y + 0.025, z], { sides: 6 });
      kit.lathe(chrome, MIRROR, [x, y + 0.115, z], {
        sides: 24,
        turn: [side * 0.3, 0, -QUARTER_TURN],
      });
    }
  }
}
