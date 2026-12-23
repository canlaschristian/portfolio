import {
  CubicBezierCurve,
  ExtrudeGeometry,
  Group,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from 'three';
import { lerp } from '../maths';
import type { Jeepney } from '../types';
import { DECK, HALF_WIDTH, RAIL } from './dimensions';
import {
  Kit,
  LYING_ACROSS,
  Place,
  Point,
  QUARTER_TURN,
  SIDES,
  Side,
  modellingKit,
  outline,
  polygon,
  smoothed,
} from './kit';
import type { Materials } from './materials';
import { addRoofRibbons } from './ribbons';
import { addVisor } from './visor';

/* The roof with its rack. It lifts off the cabin as one piece. */

/** The height of the gutter, where the roof meets the sides. */
const GUTTER = 2.14;

/**
 * The curve of the roof, from the gutter (0) up to the ridge (1): the distance from the middle, and
 * the height above the gutter.
 */
const SHOULDER = new CubicBezierCurve(
  new Vector2(0.97, 0.05),
  new Vector2(0.8, 0.11),
  new Vector2(0.4, 0.13),
  new Vector2(0, 0.13),
);

/** Where the posts of the rack are along the roof. */
const RACK_POSTS = Array.from({ length: 6 }, (_, i) => 0.8 - i * 0.64);

/** Builds the roof, and returns the places of the bulbs along its edge. */
export function addRoof(roof: Group, materials: Materials): Jeepney['bulbs'] {
  const kit = modellingKit(roof);
  addShell(kit, materials);
  for (const side of SIDES) {
    addSideBoard(kit, materials, side);
    addGrabRail(kit, materials, side);
    addRackRail(kit, materials, side);
  }
  addRearBoard(kit, materials);
  addPaintedLines(kit, materials);
  addSeams(kit, materials);
  addDeck(kit, materials);
  addCeiling(kit, materials);
  addVisor(kit, materials);
  addRoofRibbons(roof, materials.ribbon);
  const bulbs = addBulbs(kit, materials);
  kit.finish();
  return bulbs;
}

/** The curved sheet, and a round edge at both ends of it. */
function addShell(kit: Kit, { steel }: Materials): void {
  // Up one shoulder and down the other. `v0` to `v3` are the four points that make the curve.
  const { v0, v1, v2, v3 } = SHOULDER;
  const section = outline((pen) => {
    pen.moveTo(-0.96, 0);
    pen.lineTo(0.96, 0);
    pen.lineTo(v0.x, v0.y);
    pen.bezierCurveTo(v1.x, v1.y, v2.x, v2.y, v3.x, v3.y);
    pen.bezierCurveTo(-v2.x, v2.y, -v1.x, v1.y, -v0.x, v0.y);
  });
  const shell = new ExtrudeGeometry(section, {
    depth: 4.46,
    bevelEnabled: false,
    curveSegments: 14,
  });
  kit.add(steel, smoothed(shell.rotateY(QUARTER_TURN).translate(-2.82, GUTTER, 0)));

  for (const x of [-2.82, 1.64]) {
    const edge: Place[] = [
      [x, 2.17, -0.965],
      [x, 2.2, -0.93],
      [x, 2.244, -0.6],
      [x, 2.27, 0],
      [x, 2.244, 0.6],
      [x, 2.2, 0.93],
      [x, 2.17, 0.965],
    ];
    kit.tube(steel, 0.016, edge, { pieces: 36 });
  }
}

/** The board under the edge of the roof, with chrome above and below. The band is painted on it. */
function addSideBoard(kit: Kit, { steel, chrome }: Materials, side: Side): void {
  kit.box(steel, [4.3, 0.26, 0.03], [-0.6, 2.03, side * HALF_WIDTH], { round: 0.01 });
  for (const y of [1.905, 2.145]) {
    kit.box(chrome, [4.36, 0.022, 0.03], [-0.6, y, side * (HALF_WIDTH + 0.012)], { round: 0.008 });
  }
}

/** The rail under the ceiling that the passengers hold on to. */
function addGrabRail(kit: Kit, { chrome }: Materials, side: Side): void {
  const z = side * 0.42;
  kit.tube(chrome, 0.014, [
    [0.9, 1.97, z],
    [-2.66, 1.97, z],
  ]);
}

/** The rail along the rack, on six posts. At both ends it comes down to the roof. */
function addRackRail(kit: Kit, { chrome }: Materials, side: Side): void {
  const z = side * RAIL.z;
  const rail: Place[] = [
    [1.3, 2.24, z],
    [1.2, 2.37, z],
    [1, RAIL.y, z],
    [-2.4, RAIL.y, z],
    [-2.6, 2.37, z],
    [-2.7, 2.24, z],
  ];
  kit.tube(chrome, 0.018, rail, { softness: 0.12, pieces: 70 });
  for (const x of RACK_POSTS) {
    kit.cylinder(chrome, 0.011, 0.15, [x, 2.32, z], { sides: 8 });
  }
}

/** The board over the rear door. The name on it is painted in `boards.ts`. */
function addRearBoard(kit: Kit, { steel }: Materials): void {
  kit.box(steel, [0.03, 0.26, 1.86], [-2.72, 2.03, 0], { round: 0.01 });
}

/** Two lines of paint along both shoulders of the roof. */
function addPaintedLines(kit: Kit, { red, cream }: Materials): void {
  addPaintedLine(kit, red, 0.1, 0.19);
  addPaintedLine(kit, cream, 0.205, 0.23);
}

/** `from`, `to`: the part of the shoulder that it covers. */
function addPaintedLine(kit: Kit, paint: MeshStandardMaterial, from: number, to: number): void {
  const points = shoulderPoints(from, to, 4);
  for (const side of SIDES) {
    const above = points.map(({ x, y }): Point => [side * x, y + 0.004]);
    const below = points.map(({ x, y }): Point => [side * x, y - 0.01]);
    const strip = polygon([...above, ...below.reverse()]);
    const line = new ExtrudeGeometry(strip, { depth: 4.44, bevelEnabled: false });
    kit.add(paint, line.rotateY(QUARTER_TURN).translate(-2.81, GUTTER, 0));
  }
}

/** Seams where the sheets of the roof meet: beside the rack, and right across in front of it. */
function addSeams(kit: Kit, { steel }: Materials): void {
  for (const x of RACK_POSTS) {
    addSeam(kit, steel, x, 0.42);
  }
  for (let i = 0; i < 4; i++) {
    addSeam(kit, steel, 1.12 + i * 0.11, 1);
  }
}

/** `to`: how far up both shoulders it goes. At 1 the two halves meet on the ridge. */
function addSeam(kit: Kit, steel: MeshStandardMaterial, x: number, to: number): void {
  const points = shoulderPoints(0, to, 5);
  for (const side of SIDES) {
    const path = points.map((point): Place => [x, 2.141 + point.y, side * point.x]);
    kit.tube(steel, 0.008, path, { pieces: 14, sides: 6 });
  }
}

/** Points along the curve of the roof, in equal steps from one share of it to another. */
function shoulderPoints(from: number, to: number, steps: number): Vector2[] {
  return Array.from({ length: steps + 1 }, (_, i) => SHOULDER.getPoint(lerp(from, to, i / steps)));
}

/** A rail at both ends of the rack, and a deck of painted slats on bearers, for the cargo. */
function addDeck(kit: Kit, { chrome, steel, cobalt }: Materials): void {
  for (const x of [0.8, -2.4]) {
    kit.cylinder(chrome, 0.014, 1.4, [x, RAIL.y, 0], { sides: 8, turn: LYING_ACROSS });
  }
  for (const x of RACK_POSTS) {
    kit.box(steel, [0.045, 0.03, 1.42], [x, DECK - 0.037, 0], { round: 0.008, steps: 1 });
  }
  for (let i = -3; i <= 3; i++) {
    kit.box(cobalt, [3.66, 0.022, 0.15], [-0.8, DECK - 0.011, i * 0.172], {
      round: 0.006,
      steps: 1,
    });
  }
}

function addCeiling(kit: Kit, { cream }: Materials): void {
  kit.box(cream, [4.3, 0.02, 1.84], [-0.6, 2.13, 0], { round: 0.005 });
}

/** A string of bulbs under the gutter: along both sides from front to back, then across it. */
function addBulbs(kit: Kit, { amber }: Materials): Place[] {
  const places: Place[] = [];
  for (let i = 0; i < 27; i++) {
    for (const side of SIDES) {
      places.push([1.44 - i * 0.16, 2.15, side * (HALF_WIDTH + 0.026)]);
    }
  }
  for (let i = 0; i < 11; i++) {
    places.push([-2.765, 2.15, (i - 5) * 0.16]);
  }
  for (const place of places) {
    kit.add(amber, new SphereGeometry(0.017, 8, 5).translate(...place));
  }
  return places;
}
