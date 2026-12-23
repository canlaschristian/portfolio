import { BoxGeometry, Group } from 'three';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS, WHEEL_Z } from './dimensions';
import {
  FACING_FRONT,
  FULL_TURN,
  Kit,
  LYING_ACROSS,
  LYING_ALONG,
  Place,
  Point,
  SIDES,
  modellingKit,
} from './kit';
import type { Materials } from './materials';

/* What stands on the road, below the springs: the frame, the axles, and the four wheels. */

/** Half the width of a tyre. */
const HALF_TYRE = 0.115;

/** Builds the chassis, and returns the wheels: front right, front left, rear right, rear left. */
export function addChassis(chassis: Group, materials: Materials): Group[] {
  const kit = modellingKit(chassis);
  addFrame(kit, materials);
  addAxles(kit, materials);
  addTankAndExhaust(kit, materials);
  addFloor(kit, materials);
  kit.finish();
  return addWheels(chassis, materials);
}

/** Two long beams on leaf springs, and six short ones across. */
function addFrame(kit: Kit, { iron }: Materials): void {
  for (const z of [-0.4, 0.4]) {
    kit.box(iron, [5.5, 0.13, 0.07], [-0.1, 0.54, z]);
    for (const axle of [FRONT_AXLE, REAR_AXLE]) {
      kit.tube(iron, 0.022, springLeaf(axle, z, 0.5, 0.5), { pieces: 14 });
      kit.tube(iron, 0.022, springLeaf(axle, z, 0.38, 0.47), { pieces: 14 });
    }
  }
  for (const x of [2.5, 1.4, 0.3, -0.6, -1.9, -2.6]) {
    kit.box(iron, [0.1, 0.1, 0.82], [x, 0.54, 0]);
  }
}

/** It hangs from both of its ends, `reach` in front of the axle and behind it. */
function springLeaf(axle: number, z: number, reach: number, y: number): Place[] {
  return [
    [axle - reach, y, z],
    [axle, y - 0.1, z],
    [axle + reach, y, z],
  ];
}

function addAxles(kit: Kit, { iron, steel }: Materials): void {
  for (const x of [FRONT_AXLE, REAR_AXLE]) {
    kit.cylinder(iron, 0.045, 1.5, [x, WHEEL_RADIUS, 0], { turn: LYING_ACROSS });
  }
  // The drive shaft turns the rear axle through the round housing in its middle.
  kit.ball(iron, 0.15, [REAR_AXLE, WHEEL_RADIUS, 0], [1.1, 1, 0.8]);
  kit.cylinder(steel, 0.035, 3, [0.4, 0.43, 0], { turn: LYING_ALONG });
}

/** The fuel tank with its two straps, and the exhaust pipe on the other side. */
function addTankAndExhaust(kit: Kit, { steel, black }: Materials): void {
  kit.cylinder(steel, 0.16, 0.8, [0.02, 0.43, 0.62], { sides: 36, turn: LYING_ALONG });
  for (const x of [-0.2, 0.24]) {
    kit.ring(black, 0.162, 0.012, [x, 0.43, 0.62], { turn: FACING_FRONT });
  }
  kit.tube(steel, 0.035, [
    [1.2, 0.42, -0.5],
    [0.2, 0.36, -0.55],
    [-1, 0.3, -0.6],
    [-2.2, 0.36, -0.6],
    [-2.9, 0.36, -0.62],
  ]);
}

/** Under the cabin, and under the driver. */
function addFloor(kit: Kit, { iron }: Materials): void {
  kit.box(iron, [3.5, 0.05, 1.76], [-0.98, 0.62, 0]);
  kit.box(iron, [0.95, 0.05, 1.5], [1.1, 0.62, 0]);
}

/** One wheel is modelled, and all four share it. */
function addWheels(chassis: Group, materials: Materials): Group[] {
  const model = modelWheel(materials);
  return [FRONT_AXLE, REAR_AXLE].flatMap((x) =>
    SIDES.map((side) => {
      const wheel = new Group();
      wheel.position.set(x, WHEEL_RADIUS, side * WHEEL_Z);
      const copy = model.clone();
      if (side < 0) {
        copy.rotation.y = Math.PI; // so that the hub cap is on the outside here too
      }
      wheel.add(copy);
      chassis.add(wheel);
      return wheel;
    }),
  );
}

/** A wheel for the right-hand side, around the origin. */
function modelWheel({ rubber, black, cream, chrome, iron }: Materials): Group {
  const wheel = new Group();
  const kit = modellingKit(wheel);

  // Profiles for the lathe: the radius, and how far that is from the middle of the wheel. For the
  // tyre as a share of half its width, for the hub cap in metres.
  // prettier-ignore
  const tyre = [
    [0.2, -0.8], [0.27, -0.98], [0.33, -1], [0.362, -0.8], [WHEEL_RADIUS, -0.45],
    [WHEEL_RADIUS, 0.45], [0.362, 0.8], [0.33, 1], [0.27, 0.98], [0.2, 0.8],
  ].map(([radius, share]): Point => [radius, share * HALF_TYRE]);
  // prettier-ignore
  const hubCap: Point[] = [
    [0.252, 0.1], [0.246, 0.118], [0.222, 0.118], [0.206, 0.07], [0.135, 0.06],
    [0.115, 0.09], [0.1, 0.14], [0.045, 0.18], [0, 0.186],
  ];

  // The tyre with its tread, and a cream ring on the outside.
  kit.lathe(rubber, tyre, [0, 0, 0], { sides: 56, turn: LYING_ACROSS });
  for (const [angle, x, y] of around(44, WHEEL_RADIUS)) {
    const tread = new BoxGeometry(0.012, 0.012, 0.15).rotateZ(angle).translate(x, y, 0);
    kit.add(black, tread);
  }
  kit.ring(cream, 0.283, 0.02, [0, 0, HALF_TYRE - 0.004], { flat: 0.38, pieces: 56 });

  // The hub cap, the dark rim that shows behind it, and a ring of eight holes.
  kit.lathe(chrome, hubCap, [0, 0, 0], { sides: 48, turn: LYING_ACROSS });
  kit.cylinder(iron, 0.235, 0.13, [0, 0, 0], { turn: LYING_ACROSS });
  for (const [, x, y] of around(8, 0.17)) {
    kit.cylinder(black, 0.02, 0.01, [x, y, 0.068], { sides: 12, turn: LYING_ACROSS });
  }
  kit.finish();
  return wheel;
}

/** Places at equal distances on a circle, with the angle of each. */
function around(count: number, radius: number): [angle: number, x: number, y: number][] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * FULL_TURN;
    return [angle, Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}
