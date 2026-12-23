import {
  BackSide,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type BufferGeometry,
  type Side,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { lerp, rad } from '../maths';

/*
 * What the steel mirrors: a photographer's studio, which is a dim round room with softboxes on its
 * wall. Each softbox has one hard edge, and there are black flags between them. That is what draws
 * clear lines on polished metal.
 *
 * The ground and the lights under the ceiling are not in this picture. They are worked out for
 * every point of the steel: see `studio-light.glsl.ts`.
 */

/** A card on the wall: a softbox, or a black flag. */
interface Card {
  /** Where it begins and ends, in degrees round the jeepney: 0 is in front, 90 on its right. */
  readonly from: number;
  readonly to: number;
  /** Its edges, in metres above the ground. */
  readonly bottom: number;
  readonly top: number;
  /** How bright it is where it begins, which is the hard edge of a softbox, and where it ends. */
  readonly light: readonly [begin: number, end: number];
}

// prettier-ignore
const CARDS: readonly Card[] = [
  { from: 136, to: 100, bottom: 0.5, top: 5.5, light: [1.5, 0.45] },
  { from: 153, to: 136, bottom: 0, top: 3.4, light: [0.03, 0.03] },
  { from: -26, to: -50, bottom: 0.4, top: 5, light: [1.5, 0.3] },
  { from: -10, to: -26, bottom: 0, top: 4, light: [0.03, 0.03] },
  { from: 178, to: 214, bottom: 1.4, top: 3.2, light: [1.6, 0.3] },
  { from: 48, to: 26, bottom: 0.3, top: 4.5, light: [1.5, 0.3] },
  { from: 98, to: 80, bottom: 0, top: 1.25, light: [0.04, 0.04] },
  { from: 70, to: 50, bottom: 0, top: 4, light: [0.04, 0.04] },
];

/** How far the cards are from the middle of the room, in metres. */
const CARD_DISTANCE = 9;
/** The wall is further away, so that the cards hang in front of it. */
const ROOM_RADIUS = 20;
/** The picture is taken in the middle, one metre above the ground. */
const EYE_LEVEL = 1;

const WALL = new Color('#dfe6f0');

/** Takes a picture of the studio in all directions, with blurred copies for rougher materials. */
export function studioReflections(gl: WebGLRenderer): Texture {
  const studio = new Scene();
  studio.add(room(), ...CARDS.map(hang));

  const generator = new PMREMGenerator(gl);
  const { texture } = generator.fromScene(studio, 0.01);
  generator.dispose();
  return texture;
}

/** The wall all around, brightest at the horizon and dimmer towards the top. */
function room(): Mesh {
  const ball = new SphereGeometry(ROOM_RADIUS, 48, 24);
  const corners = ball.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < corners.count; i++) {
    const height = corners.getY(i) / ROOM_RADIUS;
    const light = height < 0 ? 0.4 : 0.34 + 0.26 * Math.exp(-height * 4);
    colours.push(WALL.r * light, WALL.g * light, WALL.b * light);
  }
  return shining(ball, colours, BackSide);
}

/** Hangs up a card, bent to follow the wall. */
function hang({ from, to, bottom, top, light: [begin, end] }: Card): Mesh {
  const sheet = new PlaneGeometry(1, 1, 12, 1);
  const corners = sheet.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < corners.count; i++) {
    /** 0 where the card begins, 1 where it ends. */
    const u = corners.getX(i) + 0.5;
    const angle = rad(lerp(from, to, u));
    const x = Math.cos(angle) * CARD_DISTANCE;
    const y = (corners.getY(i) > 0 ? top : bottom) - EYE_LEVEL;
    const z = Math.sin(angle) * CARD_DISTANCE;
    corners.setXYZ(i, x, y, z);

    const light = lerp(begin, end, u);
    colours.push(light, light, light * 1.02);
  }
  return shining(sheet, colours, DoubleSide);
}

/** A thing that no light falls on: each of its corners simply has a colour, red, green and blue. */
function shining(shape: BufferGeometry, colours: number[], side: Side): Mesh {
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return new Mesh(shape, new MeshBasicMaterial({ vertexColors: true, side }));
}
