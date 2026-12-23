import { Vector2 } from 'three';
import { FACING_FRONT, Kit, POINTING_FORWARD, Point, SIDES, outline, polygon } from './kit';
import type { Materials } from './materials';

/* The visor over the windscreen, and on top of it the crown, two horns and four small lamps. */

/** How far the visor leans, in radians. */
export const VISOR_LEAN = 0.13;

/** Half of the crown's upper edge, from its end to its middle: distance from the middle, height. */
// prettier-ignore
const HALF_CROWN: readonly Point[] = [
  [0.98, 0.06], [0.8, 0.035], [0.62, 0.1], [0.44, 0.075], [0.27, 0.15], [0.14, 0.165], [0, 0.27],
];

export function addVisor(kit: Kit, materials: Materials): void {
  addBox(kit, materials);
  addCrown(kit, materials);
  addStar(kit, materials);
  addHorns(kit, materials);
  addMarkerLamps(kit, materials);
}

/** A long blue board, a floor below it, a cheek at both ends. `boards.ts` paints the name on it. */
function addBox(kit: Kit, { cobalt, steel }: Materials): void {
  kit.box(cobalt, [0.05, 0.36, 2], [1.93, 2.08, 0], { round: 0.022, turn: [0, 0, VISOR_LEAN] });
  kit.box(steel, [0.36, 0.035, 1.94], [1.76, 1.92, 0], { round: 0.015 });
  const cheek = polygon([
    [1.6, 1.92],
    [1.93, 1.92],
    [1.9, 2.25],
    [1.6, 2.2],
  ]);
  for (const side of SIDES) {
    kit.plate(cobalt, cheek, 0.02, [0, 0, side * 0.975 - 0.01], { bevel: 0.006 });
  }
}

/** A red board that rises in waves to the middle, with a chrome edge. */
function addCrown(kit: Kit, { red, chrome }: Materials): void {
  const edge: Point[] = [
    ...HALF_CROWN.map(([z, y]): Point => [-z, y]),
    ...HALF_CROWN.slice(0, -1).reverse(),
  ];
  const [end, ...waves] = edge.map((point) => new Vector2(...point));
  const crown = outline((pen) => {
    pen.moveTo(-0.98, 0);
    pen.lineTo(end.x, end.y);
    pen.splineThru(waves);
    pen.lineTo(0.98, 0);
  });
  kit.plate(red, crown, 0.02, [1.775, 2.2, 0], { bevel: 0.006, bevelSteps: 2, turn: FACING_FRONT });
  kit.tube(
    chrome,
    0.011,
    edge.map(([z, y]) => [1.785, 2.2 + y + 0.008, -z]),
    { pieces: 90 },
  );
}

function addStar(kit: Kit, { gold }: Materials): void {
  const corners = Array.from({ length: 10 }, (_, i): Point => {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? 0.034 : 0.075;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  kit.plate(gold, polygon(corners), 0.012, [1.805, 2.355, 0], {
    bevel: 0.005,
    bevelSteps: 1,
    turn: FACING_FRONT,
  });
}

function addHorns(kit: Kit, { chrome }: Materials): void {
  // From the mouthpiece to the rim of the bell, and back into it.
  // prettier-ignore
  const horn: Point[] = [
    [0, 0], [0.018, 0.01], [0.02, 0.24], [0.034, 0.34],
    [0.075, 0.42], [0.08, 0.426], [0.064, 0.42], [0.02, 0.33],
  ];
  for (const side of SIDES) {
    kit.lathe(chrome, horn, [1.56, 2.335, side * 0.5], { sides: 24, turn: POINTING_FORWARD });
    kit.cylinder(chrome, 0.01, 0.09, [1.6, 2.29, side * 0.5], { sides: 8 });
  }
}

function addMarkerLamps(kit: Kit, { amber, chrome }: Materials): void {
  for (const i of [-2, -1, 1, 2]) {
    kit.ball(amber, 0.04, [1.86, 2.305, i * 0.36], [1, 0.9, 1]);
    kit.cylinder(chrome, 0.045, 0.025, [1.86, 2.275, i * 0.36]);
  }
}
