import { BufferGeometry, CircleGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { PALETTE } from '../palette';
import { Painter, drawLettering } from '../painting';
import { POST, ROPE, TONES, fill, weave } from './materials';
import { BOTH_SIDES, Point, standingBox } from './shapes';
import type { Surface } from './sheet';
import { STENCIL, WORDS } from './words';
import type { Piece } from './workshop';

/*
 * A sleeping mat, rolled up. It lies across the rack on two blocks, so that it cannot roll away and
 * the crate in front of it does not hide its label.
 */

const WIDTH = 1.24;
const RADIUS = 0.125;
/** How high the blocks lift it, and how high the middle of the roll is then. */
const LIFT = 0.06;
const MIDDLE = LIFT + RADIUS;

const PINK = '#e8568f';
const BANDS = [PINK, PALETTE.yellow, PALETTE.green, PALETTE.yellow, PINK];

/** Half of the way round the roll: plain in the middle, coloured bands towards both ends. */
const paintMat: Painter = (g) => {
  weave(g, 70, 20, (i, j) => {
    const fromMiddle = Math.abs(i - 34.5);
    const band: string | undefined = BANDS[Math.floor((fromMiddle - 21) / 2)];
    if ((i + j) % 2) {
      return band ?? TONES.straw;
    }
    return band ? TONES.straw : '#efcd8a';
  });
};

/** What you see at both ends of the roll: a line that winds five times round. */
const paintEnd: Painter = (g, width, height) => {
  fill(g, TONES.darkStraw);
  g.strokeStyle = '#5b3310';
  g.lineWidth = width * 0.022;
  g.beginPath();
  const last = 31.4;
  for (let angle = 0; angle < last; angle += 0.15) {
    const radius = width * (0.03 + (0.44 * angle) / last);
    g.lineTo(width / 2 + Math.cos(angle) * radius, height / 2 + Math.sin(angle) * radius);
  }
  g.stroke();
};

/**
 * The label goes all the way round. The word sits towards the front, where the camera on the road
 * sees it and the one behind the jeepney does not.
 */
const paintLabel: Painter = (g, width, height) => {
  fill(g, PALETTE.cream);
  g.fillStyle = PALETTE.red;
  for (const x of [0.05, 0.9]) {
    g.fillRect(width * x, 0, width * 0.05, height);
  }
  drawLettering(g, WORDS.mat, width / 2, height * 0.605, height * 0.3, {
    ...STENCIL,
    face: PALETTE.red,
    width: width * 0.54,
  });
};

const MAT: Surface = { width: WIDTH, height: 0.4, paint: paintMat };
const END: Surface = { width: 0.26, height: 0.26, paint: paintEnd };
const LABEL: Surface = { width: 0.36, height: 0.8, paint: paintLabel };

/** A cylinder that lies across the jeepney, open at both ends. */
function roll(radius: number, width: number): BufferGeometry {
  return new CylinderGeometry(radius, radius, width, 28, 1, true)
    .rotateX(Math.PI / 2)
    .translate(0, MIDDLE, 0);
}

function endOfRoll(side: number): BufferGeometry {
  return new CircleGeometry(RADIUS, 28)
    .rotateY(side > 0 ? 0 : Math.PI)
    .translate(0, MIDDLE, (side * WIDTH) / 2);
}

/** Over the roll and down to the deck on both sides. */
function overRoll(z: number): Point[] {
  return [
    [-0.25, 0.004, z],
    [-0.115, MIDDLE + 0.075, z],
    [0, MIDDLE + RADIUS + 0.016, z],
    [0.115, MIDDLE + 0.075, z],
    [0.25, 0.004, z],
  ];
}

export const mat: Piece = {
  surfaces: [MAT, END, LABEL],
  build({ cover, wrap, rope }) {
    /** Where the blocks are, and the ropes that hold the roll on them. */
    const supports = [-0.4, 0.4];
    return {
      body: [
        wrap(roll(RADIUS, WIDTH), MAT, { repeats: 2, sideways: true }),
        wrap(roll(RADIUS + 0.003, 0.36), LABEL, { sideways: true }),
        ...BOTH_SIDES.map((side) => cover(endOfRoll(side), END)),
        ...supports.flatMap((z) => {
          const block = standingBox(0.24, LIFT + 0.012, 0.09, 0.006).translate(0, 0, z);
          const band = new TorusGeometry(RADIUS + 0.004, 0.01, 6, 28).translate(0, MIDDLE, z);
          return [cover(block, POST), wrap(band, ROPE, { repeats: 28 })];
        }),
      ],
      ropes: supports.map((z) => rope(overRoll(z), { segments: 24 })),
    };
  },
};
