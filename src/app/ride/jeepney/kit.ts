import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/*
 * A small kit to model with. The jeepney is made of hundreds of simple shapes, and drawing them one
 * by one would be too slow. So the kit collects them, and in the end joins all the shapes of one
 * material into a single mesh.
 *
 * Measures are in metres: x runs along the jeepney to its front, y up, and z across it to its
 * right-hand side, where the kerb is.
 */

/** A place: along the jeepney, up, and across it. */
export type Place = readonly [x: number, y: number, z: number];

/** The size of a box, in the same order. */
type Size = readonly [length: number, height: number, width: number];

/** A point of a flat outline. In the profile of something turned on a lathe, `x` is the radius. */
export type Point = readonly [x: number, y: number];

/** A turn in radians: round the x axis first, then round y, then round z. */
type Turn = readonly [x: number, y: number, z: number];

/** The right-hand side and the left. Most things are there twice: multiply their `z` by it. */
export const SIDES = [1, -1] as const;
export type Side = (typeof SIDES)[number];

/** Once round, in radians. It is 2π, rounded: every ring was drawn with this number. */
export const FULL_TURN = 6.2832;
export const QUARTER_TURN = Math.PI / 2;

/** Rings and plates are made facing the right-hand side. These turn them to the front or back. */
export const FACING_FRONT: Turn = [0, QUARTER_TURN, 0];
export const FACING_BACK: Turn = [0, -QUARTER_TURN, 0];

/** Cylinders and lathed shapes are made standing upright. These lay them down. */
export const LYING_ALONG: Turn = [0, 0, QUARTER_TURN];
export const LYING_ACROSS: Turn = [QUARTER_TURN, 0, 0];
/** Lying along the jeepney, with the top to the front. */
export const POINTING_FORWARD: Turn = [0, 0, -QUARTER_TURN];

interface Turned {
  readonly turn?: Turn;
}

interface BoxOptions extends Turned {
  /** The radius of the rounded edges. */
  readonly round?: number;
  /** In how many steps an edge is rounded. */
  readonly steps?: number;
}

interface RoundOptions extends Turned {
  /** How many flat sides make up the round one. */
  readonly sides?: number;
}

interface CylinderOptions extends RoundOptions {
  /** The radius at the bottom, if it is another one than at the top. */
  readonly foot?: number;
}

interface RingOptions extends Turned {
  /** How far round it goes, in radians. */
  readonly arc?: number;
  /** Presses the ring flat, to this share of its thickness. */
  readonly flat?: number;
  /** How many straight pieces make up the round. */
  readonly pieces?: number;
}

interface TubeOptions {
  /** How softly it swings round a point: 0.5 flows, and close to 0 it is a pipe with bends. */
  readonly softness?: number;
  /** How many straight pieces make up its length, and how many flat sides its round. */
  readonly pieces?: number;
  readonly sides?: number;
}

interface PlateOptions extends Turned {
  /** The width of the bevel round its edges, and in how many steps it is rounded. */
  readonly bevel?: number;
  readonly bevelSteps?: number;
  /** For sheet that is bent round a curve: the light runs over the bend without corners. */
  readonly smooth?: boolean;
  /** How often the pattern of the material repeats in a metre. */
  readonly repeat?: number;
}

export type Kit = ReturnType<typeof modellingKit>;

/** An empty kit. What it collects appears in the group with `finish`. */
export function modellingKit(group: Group) {
  const collected = new Map<MeshStandardMaterial, BufferGeometry[]>();

  /** Any other shape. It has to be in its place already. */
  function add(material: MeshStandardMaterial, shape: BufferGeometry): void {
    // Some shapes come as a list of corners and an index of their triangles, others as triangles
    // only. They can only be joined when all of them are alike.
    const triangles = shape.index ? shape.toNonIndexed() : shape;
    const others = collected.get(material);
    if (others) {
      others.push(triangles);
    } else {
      collected.set(material, [triangles]);
    }
  }

  /** Turns a shape that was made around the origin, and moves it to its place. */
  function put(
    material: MeshStandardMaterial,
    shape: BufferGeometry,
    [x, y, z]: Place,
    [turnX, turnY, turnZ]: Turn = [0, 0, 0],
  ): void {
    if (turnX) {
      shape.rotateX(turnX);
    }
    if (turnY) {
      shape.rotateY(turnY);
    }
    if (turnZ) {
      shape.rotateZ(turnZ);
    }
    add(material, shape.translate(x, y, z));
  }

  return {
    add,

    /** A box with rounded edges. `at`: its middle, as for all shapes that do not say otherwise. */
    box(
      material: MeshStandardMaterial,
      [length, height, width]: Size,
      at: Place,
      { round = 0.016, steps = 2, turn }: BoxOptions = {},
    ): void {
      // Edges can never be rounder than half the thickness.
      const radius = Math.min(round, length / 2.02, height / 2.02, width / 2.02);
      put(material, new RoundedBoxGeometry(length, height, width, steps, radius), at, turn);
    },

    cylinder(
      material: MeshStandardMaterial,
      radius: number,
      height: number,
      at: Place,
      { foot = radius, sides = 24, turn }: CylinderOptions = {},
    ): void {
      put(material, new CylinderGeometry(radius, foot, height, sides), at, turn);
    },

    /** The profile goes round the upright axis, as on a lathe. `at`: where its height 0 goes. */
    lathe(
      material: MeshStandardMaterial,
      profile: readonly Point[],
      at: Place,
      { sides = 40, turn }: RoundOptions = {},
    ): void {
      const points = profile.map((point) => new Vector2(...point));
      put(material, new LatheGeometry(points, sides), at, turn);
    },

    /** A ring, or an arch. `wire`: the radius of what it is bent from. */
    ring(
      material: MeshStandardMaterial,
      radius: number,
      wire: number,
      at: Place,
      { arc = FULL_TURN, flat, pieces = 36, turn }: RingOptions = {},
    ): void {
      const ring = new TorusGeometry(radius, wire, 10, pieces, arc);
      if (flat) {
        ring.scale(1, 1, flat);
      }
      put(material, ring, at, turn);
    },

    /** A ball. `stretch` makes it longer or flatter: along the jeepney, up, and across it. */
    ball(
      material: MeshStandardMaterial,
      radius: number,
      at: Place,
      stretch: readonly [x: number, y: number, z: number] = [1, 1, 1],
    ): void {
      put(material, new SphereGeometry(radius, 24, 16).scale(...stretch), at);
    },

    /** A pipe that is bent through all the places of its path. */
    tube(
      material: MeshStandardMaterial,
      radius: number,
      path: readonly Place[],
      { softness = 0.5, pieces = 28, sides = 8 }: TubeOptions = {},
    ): void {
      const points = path.map((place) => new Vector3(...place));
      const curve = new CatmullRomCurve3(points, false, 'catmullrom', softness);
      add(material, new TubeGeometry(curve, pieces, radius, sides));
    },

    /**
     * A plate cut out along an outline. `at`: where the origin of the outline goes. From there the
     * plate is `thickness` thick, towards the side that it faces.
     */
    plate(
      material: MeshStandardMaterial,
      outline: Shape,
      thickness: number,
      at: Place,
      { bevel = 0.012, bevelSteps = 3, smooth = false, repeat, turn }: PlateOptions = {},
    ): void {
      const plate = new ExtrudeGeometry(outline, {
        depth: thickness,
        bevelEnabled: true,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: bevelSteps,
        curveSegments: 20,
      });
      if (repeat) {
        const uv = plate.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * repeat, uv.getY(i) * repeat);
        }
      }
      put(material, smooth ? smoothed(plate) : plate, at, turn);
    },

    /** Joins the shapes, one mesh for each material, and puts them into the group. */
    finish(): void {
      for (const [material, shapes] of collected) {
        const isGlass = material.transparent;
        const mesh = new Mesh(mergeGeometries(shapes), material);
        mesh.castShadow = !isGlass;
        // On bright metal the sun is only a glint: not worth sixteen looks at the shadow per pixel.
        mesh.receiveShadow = material.metalness <= 0.9;
        // Glass comes after everything that is seen through it.
        mesh.renderOrder = isGlass ? 3 : 0;
        group.add(mesh);
      }
    },
  };
}

/** Lets the light run smoothly over bends of up to 40 degrees, but leaves sharp edges sharp. */
export function smoothed(shape: BufferGeometry): BufferGeometry {
  return toCreasedNormals(shape, 0.7);
}

/** An outline that is drawn with a pen, the way it is done on a canvas. */
export function outline(draw: (pen: Shape) => void): Shape {
  const shape = new Shape();
  draw(shape);
  return shape;
}

/** An outline that goes straight from corner to corner. */
export function polygon(corners: readonly Point[]): Shape {
  return new Shape(corners.map((corner) => new Vector2(...corner)));
}

export function rectangle(left: number, bottom: number, right: number, top: number): Shape {
  return polygon([
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
  ]);
}
