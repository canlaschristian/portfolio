import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { PALETTE } from '../palette';

/* The paper flags of an arch, on a string from post to post. */

/** How many there are on each side of the middle. */
const FLAGS = 9;

/** Half the width of a flag, as a share of the way to the post. */
const HALF_FLAG = 0.036;

/** The height of a flag and the thickness of the string, in metres. */
const FLAG_HEIGHT = 0.15;
const STRING = 0.014;

/** From the middle of the road to where the string is tied to a post, in metres. */
const REACH = 2.18;

const { red, cream, cobalt, yellow, green, pink } = PALETTE;
const FLAG_COLOURS = [red, cream, cobalt, yellow, green, pink].map((colour) => new Color(colour));
const STRING_COLOUR = new Color(cream);

type Point = readonly [x: number, y: number, z: number];

/**
 * All the flags of one arch and their string. They are one shape with coloured corners: drawing one
 * shape takes much less time than drawing many small ones.
 */
export function bunting(): BufferGeometry {
  // Three numbers for each corner: where it is, which way it faces, and its colour.
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const triangle = (colour: Color, ...corners: readonly [Point, Point, Point]) => {
    for (const corner of corners) {
      positions.push(...corner);
      normals.push(0, 0, 1);
      colours.push(...colour.toArray());
    }
  };

  for (const side of [1, -1]) {
    /** The point of the string at `u`, 0 in the middle and 1 at the post, or `below` metres under it. */
    const point = (u: number, below = 0): Point => [
      side * REACH * u,
      stringHeight(u) - below,
      0.06,
    ];

    for (let i = 0; i < FLAGS; i++) {
      // The two sides start with different colours.
      const colour = FLAG_COLOURS[(i + (side > 0 ? 0 : 3)) % FLAG_COLOURS.length];
      const middle = (i + 0.5) / FLAGS;
      const near = middle - HALF_FLAG;
      const far = middle + HALF_FLAG;
      triangle(colour, point(near), point(far), point(far, FLAG_HEIGHT));
      triangle(colour, point(near), point(far, FLAG_HEIGHT), point(near, FLAG_HEIGHT));

      const from = i / FLAGS;
      const to = (i + 1) / FLAGS;
      triangle(STRING_COLOUR, point(from), point(to), point(to, STRING));
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

/**
 * How high the string hangs. Over the road it is nearly flat, so that the load on the roof passes
 * under it. From there to the post it hangs in a loop.
 */
function stringHeight(u: number): number {
  return 2.93 - (u < 0.34 ? sag(u, -0.34, 0.34, 0.03) : sag(u, 0.34, 1, 0.26));
}

/** How far a string sags at `u` that is tied at `from` and `to` and hangs `depth` lower half way. */
function sag(u: number, from: number, to: number, depth: number): number {
  return (4 * depth * (u - from) * (to - u)) / (to - from) ** 2;
}
