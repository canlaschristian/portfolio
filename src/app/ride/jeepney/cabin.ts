import { HALF_WIDTH, REAR_AXLE, WHEEL_Z } from './dimensions';
import {
  FACING_BACK,
  FACING_FRONT,
  Kit,
  LYING_ALONG,
  QUARTER_TURN,
  SIDES,
  Side,
  outline,
  rectangle,
} from './kit';
import type { Materials } from './materials';
import { DIAMONDS_PER_METRE } from './quilt';

/* The cabin behind the windscreen: its sides, its open back, the benches, the driver's place. */

/** The arch over the rear wheel: its middle, and its radius. */
export const REAR_ARCH = { x: REAR_AXLE, y: 0.4, radius: 0.5 } as const;

export function addCabin(kit: Kit, materials: Materials): void {
  addWindows(kit, materials);
  addSidePanels(kit, materials);
  for (const side of SIDES) {
    addSills(kit, materials, side);
    addRearCorner(kit, materials, side);
  }
  addRearStep(kit, materials);
  addBenches(kit, materials);
  addDriversPlace(kit, materials);
  addWingMirrors(kit, materials);
}

/** On each side five posts, a sill below the windows, a rail across them, chrome along the foot. */
function addWindows(kit: Kit, { steel, chrome }: Materials): void {
  for (const side of SIDES) {
    const z = side * HALF_WIDTH;
    for (const x of [0.76, -0.1, -0.96, -1.82, -2.69]) {
      kit.box(steel, [0.05, 0.62, 0.045], [x, 1.62, z], { round: 0.012 });
    }
    kit.box(steel, [3.5, 0.06, 0.06], [-0.965, 1.345, z], { round: 0.02 });
    kit.tube(chrome, 0.013, [
      [0.74, 1.47, z],
      [-2.66, 1.47, z],
    ]);
    kit.box(chrome, [3.5, 0.035, 0.028], [-0.965, 0.545, side * (HALF_WIDTH + 0.015)], {
      round: 0.012,
    });
  }
}

/** The pressed steel below the windows, cut out round the rear wheel. */
function addSidePanels(kit: Kit, { quilt }: Materials): void {
  const { x, y, radius } = REAR_ARCH;
  const panel = outline((pen) => {
    pen.moveTo(0.79, 0.52);
    pen.lineTo(0.79, 1.33);
    pen.lineTo(-2.72, 1.33);
    pen.lineTo(-2.72, 0.52);
    pen.lineTo(x - 0.485, 0.52);
    pen.absarc(x, y, radius, Math.PI - 0.24, 0.24, true);
    pen.lineTo(0.79, 0.52);
  });
  const pressed = { bevel: 0.006, repeat: DIAMONDS_PER_METRE };
  kit.plate(quilt, panel, 0.02, [0, 0, HALF_WIDTH - 0.03], pressed);
  kit.plate(quilt, panel, 0.02, [0, 0, -HALF_WIDTH + 0.01], pressed);
}

/** Chrome round the wheel, the sill and the step of the front door, and the mud flap. */
function addSills(kit: Kit, { chrome, steel, rubber }: Materials, side: Side): void {
  const { x, y, radius } = REAR_ARCH;
  kit.ring(chrome, radius, 0.018, [x, y, side * (HALF_WIDTH + 0.005)], {
    arc: 2.66,
    turn: [0, 0, 0.24],
  });
  kit.box(steel, [0.78, 0.24, 0.04], [1.14, 0.64, side * (HALF_WIDTH - 0.02)], { round: 0.015 });
  kit.box(chrome, [0.82, 0.03, 0.2], [1.14, 0.5, side * (HALF_WIDTH + 0.02)], { round: 0.01 });
  kit.box(rubber, [0.02, 0.42, 0.32], [REAR_AXLE - 0.62, 0.3, side * WHEEL_Z], { round: 0.008 });
}

/** Beside the open rear door: a panel with the lamps and a yellow board, a grab rail, a post. */
function addRearCorner(kit: Kit, materials: Materials, side: Side): void {
  const { quilt, tail, chrome, amber, steel, yellow } = materials;
  kit.plate(quilt, rectangle(-0.27, -0.4, 0.27, 0.4), 0.02, [-2.7, 0.93, side * 0.67], {
    bevel: 0.006,
    repeat: DIAMONDS_PER_METRE,
    turn: FACING_BACK,
  });

  kit.cylinder(tail, 0.062, 0.04, [-2.74, 1.14, side * 0.7], { turn: LYING_ALONG });
  kit.ring(chrome, 0.066, 0.012, [-2.755, 1.14, side * 0.7], { turn: FACING_FRONT });
  kit.cylinder(amber, 0.046, 0.04, [-2.74, 0.97, side * 0.7], { turn: LYING_ALONG });

  const doorway = side * 0.37;
  kit.tube(chrome, 0.016, [
    [-2.76, 0.78, doorway],
    [-2.78, 1.3, doorway],
    [-2.76, 1.9, doorway],
  ]);
  kit.box(steel, [0.05, 0.62, 0.05], [-2.69, 1.62, doorway], { round: 0.012 });

  kit.box(yellow, [0.016, 0.23, 0.44], [-2.733, 0.72, side * 0.67], { round: 0.006 });
}

function addRearStep(kit: Kit, { chrome }: Materials): void {
  kit.box(chrome, [0.26, 0.05, 1.4], [-2.86, 0.4, 0], { round: 0.02 });
}

/** Two long benches that face each other. Seams part each of them into eight seats. */
function addBenches(kit: Kit, { leather, steel, black }: Materials): void {
  for (const side of SIDES) {
    kit.box(leather, [3.3, 0.1, 0.42], [-0.96, 0.98, side * 0.68], { round: 0.04 });
    kit.box(leather, [3.3, 0.26, 0.07], [-0.96, 1.2, side * 0.885], { round: 0.03 });
    kit.box(steel, [3.3, 0.3, 0.03], [-0.96, 0.78, side * 0.5]);
    for (let i = 1; i < 8; i++) {
      const x = 0.69 - i * 0.4125;
      kit.box(black, [0.008, 0.012, 0.4], [x, 1.03, side * 0.68], { round: 0.003 });
    }
  }
}

/** The front seat, the steering wheel on its column, and the wooden tray for the coins. */
function addDriversPlace(kit: Kit, { leather, black, wood }: Materials): void {
  kit.box(leather, [0.42, 0.1, 1.5], [1.02, 0.98, 0], { round: 0.04 });
  kit.box(leather, [0.08, 0.4, 1.5], [0.83, 1.22, 0], { round: 0.035 });

  kit.ring(black, 0.19, 0.016, [1.27, 1.33, -0.44], { turn: [0, QUARTER_TURN, 0.5] });
  kit.cylinder(black, 0.016, 0.26, [1.35, 1.25, -0.44], { turn: [0, 0, -1.05] });

  kit.box(wood, [0.24, 0.06, 0.56], [1.38, 1.36, 0.02], { round: 0.01 });
  for (let i = 0; i < 5; i++) {
    kit.box(black, [0.18, 0.012, 0.085], [1.38, 1.388, -0.18 + i * 0.1], { round: 0.004 });
  }
}

/** The mirrors on their arms, and the foot of the aerial beside the windscreen. */
function addWingMirrors(kit: Kit, { chrome }: Materials): void {
  for (const side of SIDES) {
    kit.tube(chrome, 0.011, [
      [1.52, 1.55, side * 0.94],
      [1.62, 1.6, side * 1.1],
      [1.65, 1.66, side * 1.17],
    ]);
    kit.ball(chrome, 0.095, [1.66, 1.68, side * 1.2], [0.32, 1, 1]);
  }
  kit.cylinder(chrome, 0.014, 0.05, [1.58, 1.36, 0.95], { sides: 10 });
}
