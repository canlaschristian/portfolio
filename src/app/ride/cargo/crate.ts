import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Painter, drawLettering } from '../painting';
import { DARK, POST, TONES, fill, soften } from './materials';
import { BOTH_SIDES, box, standingBox } from './shapes';
import type { Surface } from './sheet';
import { STENCIL, WORDS } from './words';
import type { Piece } from './workshop';

/* A wooden crate: boards with gaps between them, and a post on each corner. */

const LENGTH = 0.66;
const HEIGHT = 0.31;
const WIDTH = 0.92;

/** A number from 0 to 1 that looks like chance, but is always the same for the same `k`. */
function chance(k: number): number {
  return Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
}

/** Paints boards one above the other. Another `seed` gives them other shades and another grain. */
function paintBoards(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  count: number,
  seed: number,
): void {
  const thickness = height / count;
  for (let j = 0; j < count; j++) {
    g.save();
    g.beginPath();
    g.rect(0, j * thickness, width, thickness);
    g.clip();

    fill(g, TONES.pine);
    const tint = chance(seed + j) > 0.5 ? '#8a4d1c' : '#fff0c8';
    const strength = ['14', '22', '2e'][Math.floor(chance(seed + j * 7) * 3)];
    fill(g, tint + strength);
    for (let i = 0; i < thickness / 2.4; i++) {
      const y = (j + chance(seed + j * 31 + i)) * thickness;
      const bow = (chance(seed + i * 5 + j) - 0.5) * thickness * 0.5;
      g.strokeStyle = chance(i + seed) > 0.4 ? '#7d43172c' : '#fff2cf30';
      g.lineWidth = 0.8 + chance(i * 3 + seed) * 1.6;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(width * 0.3, y + bow, width * 0.65, y - bow, width, y + bow * 0.5);
      g.stroke();
    }
    g.restore();
  }
}

const paintTop: Painter = (g, width, height) => {
  paintBoards(g, width, height, 1, 3);
  drawLettering(g, WORDS.crate, width / 2, height * 0.515, height * 0.34, {
    ...STENCIL,
    face: '#b8231a',
    width: width * 0.72,
  });
};

function sidePainter(seed: number): Painter {
  return (g, width, height) => {
    paintBoards(g, width, height, 3, seed);
    soften(g, { side: 0.15, bottom: 0.3 });
  };
}

const TOP: Surface = { width: WIDTH, height: LENGTH, paint: paintTop };
const FRONT: Surface = { width: WIDTH, height: HEIGHT, paint: sidePainter(11) };
const SIDE: Surface = { width: LENGTH, height: HEIGHT, paint: sidePainter(23) };

function board(length: number, height: number, width: number): BufferGeometry {
  return box(length, height, width, 0.005);
}

/** Three boards one above the other on two opposite sides. As one shape, they share one picture. */
function boards(place: (side: number, y: number) => BufferGeometry): BufferGeometry {
  const heights = [0.047, 0.15, 0.243];
  return mergeGeometries(BOTH_SIDES.flatMap((side) => heights.map((y) => place(side, y))));
}

/** Where along the crate the boards of the lid lie, and how long they are: a wide one for the word. */
// prettier-ignore
const LID_BOARDS = [[-0.257, 0.14], [0, 0.345], [0.257, 0.14]] as const;

export const crate: Piece = {
  surfaces: [TOP, FRONT, SIDE],
  build({ cover, tieDown }) {
    /** What shows in the gaps. */
    const inside = standingBox(LENGTH - 0.05, HEIGHT - 0.02, WIDTH - 0.05, 0.01);
    const fronts = boards((side, y) =>
      board(0.018, 0.08, WIDTH - 0.02).translate(side * (LENGTH / 2 - 0.012), y, 0),
    );
    const sides = boards((side, y) =>
      board(LENGTH - 0.02, 0.08, 0.018).translate(0, y, side * (WIDTH / 2 - 0.012)),
    );
    const lid = mergeGeometries(
      LID_BOARDS.map(([x, length]) => board(length, 0.018, WIDTH).translate(x, HEIGHT - 0.009, 0)),
    );
    const posts = BOTH_SIDES.flatMap((front) =>
      BOTH_SIDES.map((side) =>
        board(0.05, HEIGHT - 0.02, 0.05).translate(
          front * (LENGTH / 2 - 0.022),
          HEIGHT / 2 - 0.01,
          side * (WIDTH / 2 - 0.022),
        ),
      ),
    );
    return {
      body: [
        cover(inside, DARK),
        cover(fronts, { top: POST, front: FRONT, side: POST }),
        cover(sides, { top: POST, front: POST, side: SIDE }),
        cover(lid, { top: TOP, front: FRONT, side: POST }),
        ...posts.map((post) => cover(post, POST)),
      ],
      ropes: [-0.26, 0.26].flatMap((x) => tieDown(x, WIDTH / 2, HEIGHT)),
    };
  },
};
