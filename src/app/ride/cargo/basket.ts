import { BufferGeometry, LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { PALETTE } from '../palette';
import { Painter, drawLettering } from '../painting';
import { ROPE, plainStraw, soften, weave } from './materials';
import { BOTH_SIDES, Point } from './shapes';
import type { Surface } from './sheet';
import { STENCIL, WORDS } from './words';
import type { Piece } from './workshop';

/* A round basket of palm leaf, with a lid and two handles of rope. */

/** With a ring of red and cream near the edge. */
const paintLid: Painter = (g, width, height) => {
  weave(g, 34, 34, (i, j) => {
    const fromMiddle = Math.hypot(i - 16.5, j - 16.5) / 17;
    if (fromMiddle > 0.74 && fromMiddle < 0.9) {
      return (i + j) % 4 < 2 ? PALETTE.red : PALETTE.cream;
    }
    return plainStraw(i, j);
  });
  drawLettering(g, WORDS.basket, width / 2, height * 0.52, height * 0.46, {
    ...STENCIL,
    width: width * 0.54,
    face: PALETTE.cobalt,
    line: PALETTE.cream,
    stroke: 0.16,
  });
};

/** The rows with blue and cream squares, and by how many squares each of them is shifted. */
// prettier-ignore
const CHECKED_ROWS = new Map([[3, 0], [4, 1], [8, 0], [9, 1]]);

/** A quarter of the way round. */
const paintWall: Painter = (g) => {
  weave(g, 24, 13, (i, j) => {
    const shift = CHECKED_ROWS.get(j);
    if (shift === undefined) {
      return plainStraw(i, j);
    }
    return (i + shift) % 2 ? PALETTE.cobalt : PALETTE.cream;
  });
  soften(g, { top: 0.3, bottom: 0.4 });
};

const LID: Surface = { width: 0.76, height: 0.76, paint: paintLid };
const WALL: Surface = { width: 0.48, height: 0.26, paint: paintWall };

/** From the bottom up: how far from the middle, and how high. */
type Outline = readonly (readonly [radius: number, y: number])[];

// prettier-ignore
const WALL_OUTLINE: Outline = [[0.285, 0], [0.305, 0.02], [0.33, 0.12], [0.342, 0.26]];
// prettier-ignore
const LID_OUTLINE: Outline = [
  [0.368, 0.25], [0.373, 0.275], [0.352, 0.295], [0.26, 0.325], [0.13, 0.344], [0, 0.35],
];

/** Turns an outline round the middle, as a potter does. */
function turn(outline: Outline): BufferGeometry {
  return new LatheGeometry(
    outline.map(([radius, y]) => new Vector2(radius, y)),
    32,
  );
}

function ring(radius: number, y: number, thickness: number): BufferGeometry {
  return new TorusGeometry(radius, thickness, 6, 32).rotateX(Math.PI / 2).translate(0, y, 0);
}

function handle(side: number): Point[] {
  return [
    [-0.075, 0.2, side * 0.342],
    [-0.06, 0.15, side * 0.377],
    [0, 0.125, side * 0.384],
    [0.06, 0.15, side * 0.377],
    [0.075, 0.2, side * 0.342],
  ];
}

/** Where a rope goes through a handle, so that the lid stays free. */
function throughHandle(side: number): Point[] {
  return [
    [-0.02, 0.118, side * 0.396],
    [0.02, 0.118, side * 0.396],
  ];
}

export const basket: Piece = {
  surfaces: [LID, WALL],
  build({ cover, wrap, rope, rail, tie }) {
    const wall = wrap(turn(WALL_OUTLINE), WALL, { repeats: 4 });
    const lid = cover(turn(LID_OUTLINE), { top: LID, front: ROPE, side: ROPE });
    const rims = [ring(0.369, 0.262, 0.017), ring(0.292, 0.012, 0.014)];
    return {
      body: [
        wall,
        lid,
        ...rims.map((rim) => wrap(rim, ROPE, { repeats: 32 })),
        ...BOTH_SIDES.map((side) => rope(handle(side), { radius: 0.012, segments: 14, bend: 0.5 })),
      ],
      ropes: BOTH_SIDES.flatMap((side) =>
        tie(rail(-0.17, side), throughHandle(side), rail(0.17, side), 18),
      ),
    };
  },
};
