import { BufferGeometry, TorusGeometry, Vector3 } from 'three';
import { DECK, RAIL } from '../jeepney/dimensions';
import { ROPE } from './materials';
import { Point, tube } from './shapes';
import type { Sheet, Surface } from './sheet';

/*
 * How a piece of the load is made: its shapes get their paint here, and it is tied to the rack.
 *
 * A shape is a list of triangles. Every corner of a triangle has a position, and a `uv`: the point of
 * the picture that shows there. To paint a shape is to give each corner the right point of the sheet.
 */

/** One piece of the load. */
export interface Piece {
  /** What is painted on this piece alone. What all of them can use is in `materials.ts`. */
  readonly surfaces: readonly Surface[];
  /** Makes its shapes, round the point where it stands: y is 0 on the deck. */
  build(tools: Workshop): {
    readonly body: BufferGeometry[];
    /** What ties it to the rack. These come on last, when it has landed. */
    readonly ropes: BufferGeometry[];
  };
}

/** Where a triangle faces. The bottom of a shape counts as its top, and the back as its front. */
type Side = 'top' | 'front' | 'side';

/** One surface for all of a shape, or one for each side. */
type Cover = Surface | Readonly<Record<Side, Surface>>;

interface RopeOptions {
  readonly radius?: number;
  /** How many short, straight bits it is made of. Each of them shows one turn of the cord. */
  readonly segments: number;
  readonly bend?: number;
  readonly surface?: Surface;
}

export type Workshop = ReturnType<typeof workshop>;

/** `z`: how far from the middle of the rack the piece stands. The rails do not move along with it. */
export function workshop(sheet: Sheet, z: number) {
  /**
   * Covers a shape as if it stood in a box: every triangle gets the surface of the side that it
   * faces. Each surface is stretched until it covers that whole side.
   */
  function cover(shape: BufferGeometry, surfaces: Cover): BufferGeometry {
    const loose = separate(shape);
    const position = loose.getAttribute('position');
    const uv = loose.getAttribute('uv');
    loose.computeBoundingBox();
    const { min, max } = loose.boundingBox!;
    const size = max.clone().sub(min);
    const triangle = [new Vector3(), new Vector3(), new Vector3()] as const;

    for (let i = 0; i < position.count; i += 3) {
      triangle.forEach((corner, k) => corner.fromBufferAttribute(position, i + k));
      const direction = directionOf(...triangle);
      const side = sideTowards(direction);
      const surface = 'paint' in surfaces ? surfaces : surfaces[side];
      triangle.forEach((corner, k) => {
        const [u, v] = flatten(corner.sub(min).divide(size), side, direction);
        uv.setXY(i + k, ...sheet.at(surface, u, v));
      });
    }
    return loose;
  }

  /**
   * Wraps a surface round something round, `repeats` times. It follows the `uv` that such a shape
   * comes with: `u` runs round it, or along a rope, and `v` from one edge to the other.
   * `sideways`: for a surface that has to be turned by a quarter first.
   */
  function wrap(
    shape: BufferGeometry,
    surface: Surface,
    { repeats = 1, sideways = false } = {},
  ): BufferGeometry {
    const loose = separate(shape);
    const uv = loose.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 3) {
      const triangle = [i, i + 1, i + 2];
      const along = triangle.map((corner) => uv.getX(corner) * repeats);
      // A picture of its own could repeat by itself, but a part of the sheet cannot. So this finds
      // the repeat that the triangle is in, and starts from 0 there. The little extra is for rounding.
      const repeat = Math.floor(Math.min(...along) + 1e-3);
      triangle.forEach((corner, k) => {
        const u = along[k] - repeat;
        const v = uv.getY(corner);
        uv.setXY(corner, ...(sideways ? sheet.at(surface, 1 - v, u) : sheet.at(surface, u, v)));
      });
    }
    return loose;
  }

  function rope(
    points: readonly Point[],
    { radius = 0.009, segments, bend = 0.12, surface = ROPE }: RopeOptions,
  ): BufferGeometry {
    return wrap(tube(points, radius, segments, bend), surface, { repeats: segments });
  }

  /** A point on a rail of the rack: the right one for a `side` of 1, the left one for -1. */
  function rail(x: number, side: number): Point {
    return [x, RAIL.y - DECK, side * RAIL.z - z];
  }

  /** The loop of a rope round a rail. */
  function knot(point: Point): BufferGeometry {
    const loop = new TorusGeometry(0.029, 0.011, 5, 12).rotateY(Math.PI / 2).scale(1.7, 1, 1);
    return cover(loop.translate(...point), ROPE);
  }

  /** A rope from one point on a rail to another. `over`: where it goes in between. */
  function tie(from: Point, over: readonly Point[], to: Point, segments: number): BufferGeometry[] {
    return [rope([from, ...over, to], { segments }), knot(from), knot(to)];
  }

  /** A rope straight across the piece at `x`. `half`: half of its width there, `top`: its height. */
  function tieDown(x: number, half: number, top: number): BufferGeometry[] {
    const above = top + 0.006;
    const over: Point[] = [
      [x, top - 0.01, half + 0.009],
      [x, above, half - 0.02],
      [x, above, -half + 0.02],
      [x, top - 0.01, -half - 0.009],
    ];
    return tie(rail(x, 1), over, rail(x, -1), 44);
  }

  return { cover, wrap, rope, rail, tie, tieDown };
}

/** Triangles share their corners to save room. Here each one needs its own: they get different paint. */
function separate(shape: BufferGeometry): BufferGeometry {
  return shape.index ? shape.toNonIndexed() : shape;
}

/** Straight out of a triangle. */
function directionOf(a: Vector3, b: Vector3, c: Vector3): Vector3 {
  return b.clone().sub(a).cross(c.clone().sub(a));
}

function sideTowards(direction: Vector3): Side {
  const x = Math.abs(direction.x);
  const y = Math.abs(direction.y);
  const z = Math.abs(direction.z);
  if (y >= x && y >= z) {
    return 'top';
  }
  return x >= z ? 'front' : 'side';
}

/**
 * Where a point of a shape lies on the surface of its side, from 0 to 1 both ways. The point is
 * counted from 0 to 1 through the shape as well. Every side reads from left to right for somebody
 * who stands in front of it, and a top for somebody in front of the jeepney.
 */
function flatten({ x, y, z }: Vector3, side: Side, direction: Vector3): [u: number, v: number] {
  switch (side) {
    case 'top':
      return [1 - z, 1 - x];
    case 'front':
      return [direction.x > 0 ? 1 - z : z, y];
    case 'side':
      return [direction.z > 0 ? x : 1 - x, y];
  }
}
