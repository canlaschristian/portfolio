import {
  BoxGeometry,
  CanvasTexture,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from 'three';
import { glide, smoothstep } from '../maths';
import { SIGN_FONT, drawLettering, paintedTexture } from '../painting';
import { PALETTE } from '../palette';
import { STOPS, Stop, roadAt } from '../route';
import type { Frame, Jeepney, Stage } from '../types';
import { bunting } from './bunting';

/*
 * The town arches: one over the road at every stop, with the employer as the name of the town. An
 * arch lies on its back on the road at first, and stands up as the jeepney comes near.
 */

/** Painted above the name of the town. */
const GREETING = 'WELCOME TO';

/** From an arch to its stop, in metres: the jeepney halts when it has just driven through. */
const BEFORE_STOP = 3.9;

/** From the middle of the road to the middle of a post, in metres. */
const POST = 2.35;

/** How high the sign begins, in metres. */
const SIGN = 2.95;

export function townArches(
  { matte, solid }: Stage,
  { materials }: Jeepney,
): { readonly group: Group; update(f: Frame): void } {
  const stripes = matte('#ffffff', { map: hazardStripes() });
  const paper = matte('#ffffff', { vertexColors: true, side: DoubleSide, roughness: 0.8 });

  /** An upright arch. Its posts stand on the x axis, and its front faces +z. */
  const build = ({ name, sign }: Stop): Group => {
    // Keep this order. Three.js draws things in the order in which their materials were made, and
    // where the board touches its cream edge, the one that is drawn later shows.
    const paint = matte(PALETTE[sign]);
    const cream = matte(PALETTE.cream);
    const yellow = matte(PALETTE.yellow, { emissive: PALETTE.yellow, emissiveIntensity: 0.25 });

    const arch = new Group();
    for (const side of [1, -1]) {
      arch.add(
        solid(new BoxGeometry(0.34, 2.6, 0.34), paint, side * POST, 1.75, 0),
        solid(new BoxGeometry(0.6, 0.5, 0.6), stripes, side * POST, 0.25, 0),
      );
    }
    arch.add(solid(bunting(), paper));

    // The sign, from back to front: its cream edge, the board, a thin yellow line, and the words.
    const line = new Mesh(signLine(), yellow);
    line.position.set(0, SIGN, 0.104);
    const words = new Mesh(new PlaneGeometry(5, 1), materials.sign(signWords(name)));
    words.position.set(0, SIGN + 0.5, 0.115);
    arch.add(
      solid(signBoard(0.07), cream, 0, SIGN, -0.12),
      solid(signBoard(0), paint, 0, SIGN, -0.02),
      line,
      words,
    );
    return arch;
  };

  const arches = STOPS.map((stop) => ({ stop, arch: build(stop) }));
  const group = new Group();
  for (const { stop, arch } of arches) {
    // It goes across the road, with its front to the camera, which looks back at the jeepney.
    const place = new Group();
    const { x, z, heading } = roadAt(stop.at - BEFORE_STOP);
    place.position.set(x, 0, z);
    place.rotation.y = Math.PI / 2 - heading;
    place.add(arch);
    group.add(place);
  }

  return {
    group,
    update({ travelled, x3 }) {
      // They all lie down again when Projects comes up.
      const staying = 1 - smoothstep(0.5, 0.74, x3);
      for (const { stop, arch } of arches) {
        const ahead = stop.at - travelled;
        const upright = uprightness(ahead) * staying;
        arch.visible = Math.abs(ahead) < 24 && upright > 0.01;
        arch.rotation.x = (-Math.PI / 2) * (1 - upright);
      }
    },
  };
}

/** How far an arch has stood up, 0 to 1, when it is still `ahead` metres to its stop. */
export function uprightness(ahead: number): number {
  return 1 - glide(smoothstep(8, 15, ahead));
}

/** The outline of the sign, with a curved top. `grow`: how much larger it is all round, in metres. */
function signOutline(grow: number): Shape {
  const side = 2.62 + grow;
  const shoulder = 0.56 + grow * 0.6;
  const top = 1.16 + grow;
  const outline = new Shape();
  outline.moveTo(-side, -grow);
  outline.lineTo(side, -grow);
  outline.lineTo(side, shoulder);
  outline.bezierCurveTo(1.3, top, -1.3, top, -side, shoulder);
  return outline;
}

/** A board with that outline, ten centimetres thick, with rounded edges. */
function signBoard(grow: number): ExtrudeGeometry {
  return new ExtrudeGeometry(signOutline(grow), {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
    curveSegments: 24,
  });
}

/** A line three centimetres wide, just inside the edge of the board. */
function signLine(): ShapeGeometry {
  const line = signOutline(-0.075);
  line.holes.push(signOutline(-0.105));
  return new ShapeGeometry(line, 24);
}

/** The greeting, and the name of the town in large letters below it. */
function signWords(town: string): CanvasTexture {
  return paintedTexture(
    5,
    1,
    (g, width, height) => {
      /** `middle`: how low the line stands. `share`: its size. Both are shares of the height. */
      const write = (text: string, middle: number, share: number) => {
        const size = height * share;
        drawLettering(g, text, width / 2, height * middle, size, {
          font: SIGN_FONT,
          face: PALETTE.cream,
          shade: '#00000066',
          off: 0.05,
          line: null,
          stroke: 0.01,
          gloss: false,
          // The letters are equally wide on every arch, unless a long name has to be squeezed.
          width: Math.min(width * 0.86, size * 0.565 * text.length),
        });
      };
      write(GREETING, 0.23, 0.17);
      write(town, 0.67, 0.66);
    },
    220,
  );
}

/** The yellow and black stripes round the feet of the posts. */
function hazardStripes(): CanvasTexture {
  return paintedTexture(0.6, 0.5, (g, width, height) => {
    g.fillStyle = PALETTE.yellow;
    g.fillRect(0, 0, width, height);
    g.fillStyle = PALETTE.ink;
    for (let i = -1; i < 3; i++) {
      const x = (width * i) / 2;
      g.beginPath();
      g.moveTo(x, height);
      g.lineTo(x + width / 4, height);
      g.lineTo(x + width / 4 + height, 0);
      g.lineTo(x + height, 0);
      g.fill();
    }
  });
}
