import { SphereGeometry } from 'three';
import { Painter, drawLettering } from '../painting';
import { TONES, TWINE, fill, soften } from './materials';
import { BOTH_SIDES, Point, standingBox } from './shapes';
import { METRE, Surface } from './sheet';
import { STENCIL, WORDS } from './words';
import type { Piece } from './workshop';

/* A cardboard box, taped shut and tied up with string. */

const LENGTH = 0.64;
const HEIGHT = 0.33;
const WIDTH = 0.78;

/** It runs over the middle of the top and a little way down both sides. */
const TAPE = { width: METRE * 0.075, colour: '#f3dba8c4' };

/** Brown, with faint ribs. */
function paintCardboard(g: CanvasRenderingContext2D): void {
  fill(g, TONES.cardboard);
  for (let y = 0; y < g.canvas.height; y += 5) {
    g.fillStyle = y % 10 ? '#8d5b2416' : '#ffe9c21c';
    g.fillRect(0, y, g.canvas.width, 3);
  }
}

const paintTop: Painter = (g, width, height) => {
  paintCardboard(g);
  soften(g, { top: 0.1, side: 0.2, bottom: 0.1 });
  g.fillStyle = TAPE.colour;
  g.fillRect(0, height / 2 - TAPE.width / 2, width, TAPE.width);
  // The gap between the two flaps shows through the tape, and the tape shines.
  g.fillStyle = '#7a4a1a55';
  g.fillRect(0, height / 2 - 1, width, 2);
  g.fillStyle = '#ffffff50';
  g.fillRect(0, height / 2 - TAPE.width * 0.36, width, TAPE.width * 0.14);

  const [above, below] = WORDS.parcel;
  const size = height * 0.37;
  drawLettering(g, above, width / 2, height * 0.235, size, { ...STENCIL, width: width * 0.62 });
  drawLettering(g, below, width / 2, height * 0.8, size, { ...STENCIL, width: width * 0.72 });
};

const paintFront: Painter = (g) => {
  paintCardboard(g);
  soften(g, { top: 0.1, side: 0.2, bottom: 0.3 });
};

const paintSide: Painter = (g, width, height) => {
  paintFront(g, width, height);
  g.fillStyle = TAPE.colour;
  g.fillRect(width / 2 - TAPE.width / 2, 0, TAPE.width, height * 0.34);
};

const TOP: Surface = { width: WIDTH, height: LENGTH, paint: paintTop };
const FRONT: Surface = { width: WIDTH, height: HEIGHT, paint: paintFront };
const SIDE: Surface = { width: LENGTH, height: HEIGHT, paint: paintSide };

/** The radius of the string. It lies on the cardboard, so its middle is this far outside the box. */
const STRING = 0.008;

/**
 * The way of a string once round the box: how far it is from the middle, and how high.
 * `half`: half of the box in that direction.
 */
function onceRound(half: number): (readonly [across: number, y: number])[] {
  // prettier-ignore
  return [
    [-half, -STRING], [half, -STRING],
    [half + STRING, 0], [half + STRING, HEIGHT],
    [half, HEIGHT + STRING], [-half, HEIGHT + STRING],
    [-half - STRING, HEIGHT], [-half - STRING, 0],
    [-half, -STRING],
  ];
}

/** One loop of the bow, which is on the string at the right. */
function loop(side: number): Point[] {
  return [
    [0, HEIGHT + 0.016, 0.32],
    [side * 0.05, HEIGHT + 0.035, 0.35],
    [side * 0.085, HEIGHT + 0.022, 0.32],
    [side * 0.05, HEIGHT + 0.014, 0.29],
    [0, HEIGHT + 0.016, 0.32],
  ];
}

export const parcel: Piece = {
  surfaces: [TOP, FRONT, SIDE],
  build({ cover, rope, tieDown }) {
    const carton = standingBox(LENGTH, HEIGHT, WIDTH, 0.012);
    const tight = { radius: STRING, bend: 0.02, surface: TWINE };
    const strings = [
      ...[-0.32, 0.32].map((z) => {
        const way = onceRound(LENGTH / 2).map(([x, y]): Point => [x, y, z]);
        return rope(way, { ...tight, segments: 36 });
      }),
      rope(
        onceRound(WIDTH / 2).map(([z, y]): Point => [0, y, z]),
        { ...tight, segments: 40 },
      ),
    ];
    const bow = BOTH_SIDES.map((side) =>
      rope(loop(side), { radius: 0.007, bend: 0.5, surface: TWINE, segments: 14 }),
    );
    const knot = new SphereGeometry(0.017, 8, 6).translate(0, HEIGHT + 0.018, 0.32);
    return {
      body: [
        cover(carton, { top: TOP, front: FRONT, side: SIDE }),
        ...strings,
        ...bow,
        cover(knot, TWINE),
      ],
      // Beside the words, not over them.
      ropes: [-0.296, 0.298].flatMap((x) => tieDown(x, WIDTH / 2, HEIGHT)),
    };
  },
};
