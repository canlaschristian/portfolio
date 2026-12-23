import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Point } from '../figure/body';

/*
 * How shapes are made. None of them comes from a file: a shape is a skin of triangles that is
 * stretched over a few rings of points, from the top to the bottom.
 */

export const FULL_TURN = Math.PI * 2;

/**
 * A surface made of triangles. `corners`: three numbers for each of them, the points that it joins.
 */
function surface(points: readonly Point[], corners: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(corners);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A closed skin over rings of `sides` points each, top ring first. `pointAt` says where a point is:
 * the angle is 0 in front, and then it goes round by the left.
 */
export function skin(
  sides: number,
  rings: number,
  pointAt: (angle: number, ring: number) => Point,
): BufferGeometry {
  const points: Point[] = [];
  const corners: number[] = [];
  for (let ring = 0; ring < rings; ring++) {
    for (let i = 0; i < sides; i++) {
      points.push(pointAt((i / sides) * FULL_TURN, ring));
      if (ring === rings - 1) {
        continue; // Nothing hangs from the lowest ring.
      }
      // Two triangles between this point, the next one, and the two below them.
      const here = ring * sides + i;
      const next = ring * sides + ((i + 1) % sides);
      corners.push(here, here + sides, next);
      corners.push(next, here + sides, next + sides);
    }
  }
  const geometry = surface(points, corners);
  roundTip(geometry, 0, sides);
  roundTip(geometry, (rings - 1) * sides, sides);
  return geometry;
}

/**
 * Crowns and fingertips are rings in which all the points lie in one place. They all get the same
 * normal there, which is the direction that the surface looks in. Otherwise the light would show
 * every triangle, as on a cut diamond. `first`: the first point of the ring.
 */
function roundTip(geometry: BufferGeometry, first: number, sides: number): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const tip = new Vector3().fromBufferAttribute(position, first);
  const sum = new Vector3();
  const v = new Vector3();
  for (let i = first; i < first + sides; i++) {
    if (v.fromBufferAttribute(position, i).distanceTo(tip) > 1e-4) {
      return; // An open ring.
    }
    sum.add(v.fromBufferAttribute(normal, i));
  }
  sum.normalize();
  for (let i = first; i < first + sides; i++) {
    normal.setXYZ(i, sum.x, sum.y, sum.z);
  }
}

/**
 * A ring of a tube: its height, half its width, and how far it reaches to the front and to the
 * back. Without the last two it is as deep as it is wide, and without the last one it is the same
 * behind as in front.
 */
export type Ring = readonly [height: number, halfWidth: number, front?: number, back?: number];

/**
 * A tube through rings, from the top to the bottom. `square`: 2 is an ellipse, 4 is nearly a box.
 */
export function tube(rings: readonly Ring[], sides = 10, square = 2): BufferGeometry {
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
  return skin(sides, rings.length, (angle, ring) => {
    const [height, halfWidth, front = halfWidth, back = front] = rings[ring];
    return [
      halfWidth * round(Math.sin(angle)),
      height,
      (front - back) / 2 + ((front + back) / 2) * round(Math.cos(angle)),
    ];
  });
}

/** The same lying down, from the heel to the toe. A ring is then: forward, half width, down, up. */
export function lyingTube(rings: readonly Ring[], sides: number, square: number): BufferGeometry {
  return tube([...rings].reverse(), sides, square).rotateX(Math.PI / 2);
}

/** A flat band along a line over the body, for straps and laces. */
export function band(line: readonly Point[], width: number): BufferGeometry {
  const points: Point[] = [];
  const corners: number[] = [];
  line.forEach(([x, y, z], i) => {
    points.push([x + width / 2, y, z], [x - width / 2, y, z]);
    if (i < line.length - 1) {
      const left = 2 * i;
      const right = left + 1;
      corners.push(left, right, left + 2);
      corners.push(right, right + 2, left + 2);
    }
  });
  return surface(points, corners);
}
