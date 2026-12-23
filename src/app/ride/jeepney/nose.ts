import type { Shape } from 'three';
import { FRONT_AXLE, HALF_WIDTH } from './dimensions';
import { addHood, addHoodMirrors, addHorses } from './hood';
import {
  FACING_FRONT,
  Kit,
  POINTING_FORWARD,
  Place,
  Point,
  SIDES,
  outline,
  rectangle,
} from './kit';
import type { Materials } from './materials';

/* The front of the jeepney, from the bumper back to the windscreen. */

export function addNose(kit: Kit, materials: Materials): void {
  addWings(kit, materials);
  addHood(kit, materials);
  addGrille(kit, materials);
  addLamps(kit, materials);
  addBumper(kit, materials);
  addHorses(kit, materials);
  addHoodMirrors(kit, materials);
  addWindscreen(kit, materials);
}

/** The wings over the front wheels, with chrome along the top and a red line round the wheel. */
function addWings(kit: Kit, { steel, chrome, red }: Materials): void {
  const wing = outline((pen) => {
    pen.moveTo(1.5, 0.5);
    pen.lineTo(1.5, 0.9);
    pen.lineTo(2.56, 0.92);
    pen.bezierCurveTo(2.78, 0.92, 2.9, 0.84, 2.9, 0.62);
    pen.lineTo(2.84, 0.5);
    pen.lineTo(FRONT_AXLE + 0.47, 0.46);
    pen.absarc(FRONT_AXLE, 0.4, 0.475, 0.14, Math.PI - 0.2, false);
    pen.lineTo(1.5, 0.5);
  });

  for (const side of SIDES) {
    kit.plate(steel, wing, 0.42, [0, 0, side > 0 ? 0.5 : -0.92], {
      bevel: 0.024,
      bevelSteps: 4,
      smooth: true,
    });

    const edge = side * HALF_WIDTH;
    // prettier-ignore
    const top: Place[] = [
      [1.52, 0.925, edge], [2.54, 0.945, edge], [2.78, 0.87, edge], [2.915, 0.64, edge],
    ];
    kit.tube(chrome, 0.015, top, { softness: 0.3 });

    const paint = side * (HALF_WIDTH + 0.004);
    kit.tube(red, 0.012, [
      [FRONT_AXLE + 0.5, 0.47, paint],
      [FRONT_AXLE + 0.36, 0.75, paint],
      [FRONT_AXLE, 0.885, paint],
      [FRONT_AXLE - 0.36, 0.75, paint],
      [FRONT_AXLE - 0.5, 0.47, paint],
    ]);
  }
}

/** Upright chrome bars in a frame, and a red badge on top. `boards.ts` paints the word on it. */
function addGrille(kit: Kit, { chrome, black, red }: Materials): void {
  const frame = roundedRectangle(0.47, 0.31, 0.09);
  frame.holes.push(roundedRectangle(0.47 - 0.06, 0.31 - 0.06, 0.09 * 0.75));
  kit.plate(chrome, frame, 0.05, [2.67, 0.93, 0], {
    bevel: 0.018,
    smooth: true,
    turn: FACING_FRONT,
  });
  kit.box(black, [0.03, 0.54, 0.84], [2.665, 0.93, 0]);
  for (let i = -5; i <= 5; i++) {
    kit.cylinder(chrome, 0.015, 0.5, [2.71, 0.93, i * 0.071], { sides: 12 });
  }

  kit.box(red, [0.02, 0.1, 0.42], [2.735, 1.125, 0], { round: 0.01 });
  kit.box(chrome, [0.015, 0.122, 0.442], [2.728, 1.125, 0], { round: 0.01 });
}

/** Around the origin. `w`, `h`: half its width and height; `corner`: the radius of the corners. */
function roundedRectangle(w: number, h: number, corner: number): Shape {
  return outline((pen) => {
    pen.moveTo(-w + corner, -h);
    pen.lineTo(w - corner, -h);
    pen.quadraticCurveTo(w, -h, w, -h + corner);
    pen.lineTo(w, h - corner);
    pen.quadraticCurveTo(w, h, w - corner, h);
    pen.lineTo(-w + corner, h);
    pen.quadraticCurveTo(-w, h, -w, h - corner);
    pen.lineTo(-w, -h + corner);
    pen.quadraticCurveTo(-w, -h, -w + corner, -h);
  });
}

/** On each side a large headlight, a small one below it, and an indicator. */
function addLamps(kit: Kit, materials: Materials): void {
  const { steel, chrome, amber } = materials;
  for (const side of SIDES) {
    addHeadlight(kit, materials, 0.135, [2.77, 1.03, side * 0.64]);
    addHeadlight(kit, materials, 0.075, [2.86, 0.74, side * 0.67]);
    kit.cylinder(steel, 0.028, 0.12, [2.7, 0.95, side * 0.64], { foot: 0.04 });

    kit.ball(amber, 0.042, [2.72, 0.985, side * 0.84]);
    kit.cylinder(chrome, 0.045, 0.03, [2.72, 0.955, side * 0.84]);
  }
}

/** A chrome bowl with a rim, a bulb in it, and a lens in front. `r`: the radius of the lens. */
function addHeadlight(kit: Kit, { chrome, lamp, lens }: Materials, r: number, at: Place): void {
  const [x, y, z] = at;
  // From the back of the bowl to the rim, and then down again on the inside.
  // prettier-ignore
  const bowl: Point[] = [
    [0, -0.95 * r], [0.55 * r, -0.8 * r], [0.92 * r, -0.3 * r], [1.02 * r, 0],
    [1.14 * r, 0.012], [1.14 * r, 0.035],
    [0.98 * r, 0.04], [0.9 * r, 0.015], [0.6 * r, -0.32 * r], [0.2 * r, -0.42 * r], [0, -0.42 * r],
  ];
  kit.lathe(chrome, bowl, at, { sides: 44, turn: POINTING_FORWARD });
  kit.ball(lamp, 0.3 * r, [x - 0.1 * r, y, z]);
  kit.ball(lens, r, [x + 0.02, y, z], [0.3, 1, 1]);
}

function addBumper(kit: Kit, { chrome, iron, yellow }: Materials): void {
  kit.box(chrome, [0.1, 0.17, 1.96], [2.98, 0.47, 0], { round: 0.04, steps: 5 });

  // The bar above it, on two posts that are bolted to the frame.
  // prettier-ignore
  const bar: Place[] = [
    [2.98, 0.6, -0.8], [3.02, 0.74, -0.74], [3.03, 0.76, 0], [3.02, 0.74, 0.74], [2.98, 0.6, 0.8],
  ];
  kit.tube(chrome, 0.026, bar, { softness: 0.2, sides: 12 });
  for (const z of [0.4, -0.4]) {
    kit.box(chrome, [0.07, 0.36, 0.07], [3.04, 0.55, z], { round: 0.03 });
    kit.box(iron, [0.34, 0.08, 0.06], [2.82, 0.52, z]);
  }

  // What the number plate is screwed to.
  kit.box(yellow, [0.012, 0.12, 0.42], [3.034, 0.465, 0], { round: 0.006 });
}

/** The wall behind the hood, and on it a frame with two panes of glass. */
function addWindscreen(kit: Kit, { steel, chrome, glass }: Materials): void {
  kit.box(steel, [0.1, 0.76, 1.84], [1.52, 0.96, 0], { round: 0.03 });
  kit.box(chrome, [0.06, 0.05, 1.88], [1.55, 1.34, 0], { round: 0.02 });

  const frame = rectangle(-0.92, 0, 0.92, 0.56);
  frame.holes.push(rectangle(-0.86, 0.05, -0.025, 0.5), rectangle(0.025, 0.05, 0.86, 0.5));
  kit.plate(steel, frame, 0.03, [1.5, 1.35, 0], { bevel: 0.009, turn: FACING_FRONT });
  for (const z of [0.443, -0.443]) {
    kit.box(glass, [0.006, 0.46, 0.84], [1.525, 1.625, z], { round: 0.002 });
  }
}
