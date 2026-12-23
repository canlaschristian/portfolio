import { BufferGeometry, ExtrudeGeometry, Shape } from 'three';
import { PALETTE } from '../palette';
import { Painter, drawLettering } from '../painting';
import { BRASS, LEATHER, TONES, disc, fill, line, soften } from './materials';
import { Point, box, standingBox, tube } from './shapes';
import { METRE, Surface } from './sheet';
import { STENCIL, WORDS } from './words';
import type { Piece } from './workshop';

/* A teal suitcase with two leather belts. Its handle is at the front. */

const LENGTH = 0.58;
const HEIGHT = 0.21;
const WIDTH = 0.9;

/** Leather corners and brass rivets. They lie over the cream line. */
function paintCorners(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  radius: number,
): void {
  for (const x of [0, width]) {
    for (const y of [0, height]) {
      disc(g, x, y, METRE * radius, TONES.leather);
    }
  }
  const inset = METRE * 0.035;
  for (const x of [inset, width - inset]) {
    for (const y of [inset, height - inset]) {
      disc(g, x, y, METRE * 0.008, TONES.brass);
    }
  }
}

const paintTop: Painter = (g, width, height) => {
  fill(g, TONES.teal);
  soften(g, { side: 0.22 });
  g.strokeStyle = PALETTE.cream;
  g.lineWidth = METRE * 0.007;
  g.strokeRect(METRE * 0.05, METRE * 0.05, width - METRE * 0.1, height - METRE * 0.1);
  paintCorners(g, width, height, 0.085);
  drawLettering(g, WORDS.suitcase, width / 2, height * 0.52, height * 0.46, {
    ...STENCIL,
    width: width * 0.56,
    face: PALETTE.cream,
    shade: '#073f45',
    off: 0.07,
    stroke: 0.02,
  });
};

const paintSide: Painter = (g, width, height) => {
  fill(g, TONES.teal);
  soften(g, { side: 0.22 });
  // The cream line where the two halves meet, with a shadow under it.
  g.fillStyle = PALETTE.cream;
  g.fillRect(0, height * 0.45, width, height * 0.1);
  g.fillStyle = `${TONES.shade}66`;
  g.fillRect(0, height * 0.55, width, height * 0.035);
  paintCorners(g, width, height, 0.075);
};

/** Leather with a row of stitches along both edges. */
const paintBelt: Painter = (g, width, height) => {
  fill(g, TONES.leather);
  g.fillStyle = '#ffd9a22e';
  g.fillRect(width * 0.3, 0, width * 0.4, height);
  g.strokeStyle = '#ffe2b0';
  g.lineWidth = Math.max(1, width * 0.045);
  g.setLineDash([height * 0.035, height * 0.03]);
  for (const x of [0.13, 0.87]) {
    line(g, width * x, 0, width * x, height);
  }
};

const TOP: Surface = { width: WIDTH, height: LENGTH, paint: paintTop };
const FRONT: Surface = { width: WIDTH, height: HEIGHT, paint: paintSide };
const SIDE: Surface = { width: LENGTH, height: HEIGHT, paint: paintSide };
const BELT: Surface = { width: 0.06, height: 0.24, paint: paintBelt };

/** A slice with round corners, a little larger than the suitcase, which hides all but its rim. */
function belt(): BufferGeometry {
  const width = 0.05;
  const radius = 0.05;
  const height = HEIGHT + 0.01;
  const x = (LENGTH + 0.016) / 2;

  const outline = new Shape();
  outline.moveTo(-x + radius, 0);
  outline.lineTo(x - radius, 0);
  outline.quadraticCurveTo(x, 0, x, radius);
  outline.lineTo(x, height - radius);
  outline.quadraticCurveTo(x, height, x - radius, height);
  outline.lineTo(-x + radius, height);
  outline.quadraticCurveTo(-x, height, -x, height - radius);
  outline.lineTo(-x, radius);
  outline.quadraticCurveTo(-x, 0, -x + radius, 0);
  const slice = { depth: width, bevelEnabled: false, curveSegments: 4 };
  return new ExtrudeGeometry(outline, slice).translate(0, 0, -width / 2);
}

const FRONT_EDGE = LENGTH / 2;

const HANDLE: readonly Point[] = [
  [FRONT_EDGE - 0.01, 0.1, -0.12],
  [FRONT_EDGE + 0.045, 0.1, -0.09],
  [FRONT_EDGE + 0.052, 0.1, 0],
  [FRONT_EDGE + 0.045, 0.1, 0.09],
  [FRONT_EDGE - 0.01, 0.1, 0.12],
];

export const suitcase: Piece = {
  surfaces: [TOP, FRONT, SIDE, BELT],
  build({ cover, tieDown }) {
    const shell = standingBox(LENGTH, HEIGHT, WIDTH, 0.045, 2);
    const belts = [-0.33, 0.33].flatMap((z) => {
      const buckle = box(0.055, 0.014, 0.068, 0.005).translate(0.14, HEIGHT + 0.012, z);
      return [cover(belt().translate(0, 0, z), BELT), cover(buckle, BRASS)];
    });
    const handle = tube(HANDLE, 0.014, 16, 0.5);
    const handleEnds = [-0.2, 0.2].map((z) =>
      box(0.02, 0.055, 0.05, 0.006).translate(FRONT_EDGE + 0.004, 0.1, z),
    );
    return {
      body: [
        cover(shell, { top: TOP, front: FRONT, side: SIDE }),
        ...belts,
        cover(handle, LEATHER),
        ...handleEnds.map((end) => cover(end, BRASS)),
      ],
      ropes: [-0.215, 0.215].flatMap((x) => tieDown(x, WIDTH / 2, HEIGHT)),
    };
  },
};
