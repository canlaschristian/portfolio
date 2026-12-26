import type {
  BufferGeometry,
  ColorRepresentation,
  Group,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Opening } from './opening';

/*
 * What the parts of the ride know about each other.
 *
 * Units are metres. +x is the front of the jeepney, y is up, and +z is its right-hand side, where
 * the kerb is. Sections are numbered: 0 the first screen, 1 What I do, 2 Tools, 3 Experience,
 * 4 Projects, 5 Contact.
 */

/** A point on the ground, and the direction of the road there in radians. */
export interface RoadPoint {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

/** One shot of the camera, before it is fitted to the window. */
export interface Shot {
  /** The lens, in degrees. */
  fov: number;
  /** The angle it is seen from, in degrees: round the jeepney, and down on to it. */
  yaw: number;
  pitch: number;
  /** The point on the jeepney that the camera looks at. */
  x: number;
  y: number;
  z: number;
  /** The size of the subject. */
  w: number;
  h: number;
  /** Where that point sits on the screen, as a share of its width and height. */
  cx: number;
  cy: number;
  /** The part of the screen that the subject may fill. */
  bw: number;
  bh: number;
  /** Where the sun stands, in degrees. */
  az: number;
}

/** One moment of the ride. It is worked out once per frame and handed to every part. */
export interface Frame {
  /** Seconds since the last frame; 0 when nothing may move by itself. */
  readonly dt: number;

  /** How far each section has changed into the next one, 0 to 1: `x0` out of section 0, and so on. */
  readonly x0: number;
  readonly x1: number;
  readonly x2: number;
  readonly x3: number;
  readonly x4: number;
  /** How far through a section that is held on the screen, 0 to 1: `d1` for section 1, and so on. */
  readonly d1: number;
  readonly d2: number;
  readonly d3: number;
  readonly d4: number;

  /**
   * The same as `x0` to `x4`, but for the ground: that is part of the page, and a swipe on a phone
   * brings the page there before the picture.
   */
  readonly ground: readonly number[];

  /** 0 by day, 1 at night. */
  readonly night: number;
  readonly shot: Shot;

  /** Metres driven along the road. */
  readonly travelled: number;
  /** Where the jeepney is. */
  readonly jeepney: RoadPoint;
  /** The point on the road that the camera watches. */
  readonly watched: RoadPoint;
  /** How sharply the road bends here: the change of heading over 2.4 metres. */
  readonly bend: number;

  /** The body on its springs, in radians: how far it dips, and how far it leans. */
  readonly pitch: number;
  readonly roll: number;
  /** How far the aerials swing. */
  readonly whip: number;
  /** Metres per second, smoothed. */
  readonly speed: number;

  /** The loading screen turns into the first screen: how far that is. `null` when it is over. */
  readonly opening: Opening | null;
  /** How bright the headlights shine by themselves, 0 to 1. */
  readonly wink: number;
  /** 1 while the visitor is about to press "Email me": the brake lights glow. */
  readonly brake: number;
  /** The horn, from 1 while it sounds down to 0. */
  readonly beep: number;
  /** 1 while the pointer or the focus is on the jeepney. */
  readonly near: number;
  /** How far the visitor has turned the jeepney, in degrees. */
  readonly turn: number;
  /** The cord was pulled: from 1 down to 0. */
  readonly ring: number;
  /** The pointer across the window, from -1 to 1. */
  readonly pointer: number;
  /** The bar of light that runs along the steel: metres from the middle of the jeepney, or -99. */
  readonly sweep: number;

  /** How far the fare has come, 0 to 6, and then the change on its way back; see `fare/timing.ts`. */
  readonly go: number;
  readonly back: number;
  /** Where the fare is, in the jeepney's own space. */
  readonly coin: Vector3;
  /** The colour of the ground in Experience, which changes from town to town. */
  readonly field: string;
}

/** The scene, and how things are made for it. */
export interface Stage {
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** What the steel reflects. */
  readonly env: Texture;
  /** Cloth, paint or rubber in the light of this scene. */
  matte(color: ColorRepresentation, options?: MeshStandardMaterialParameters): MeshStandardMaterial;
  /** A shape that throws shadows and takes them, at a place. */
  solid<G extends BufferGeometry, M extends Material | Material[]>(
    geometry: G,
    material: M,
    x?: number,
    y?: number,
    z?: number,
  ): Mesh<G, M>;
}

/** The materials of the jeepney that something else changes or uses. */
export interface JeepneyMaterials {
  readonly steel: MeshStandardMaterial;
  readonly quilt: MeshStandardMaterial;
  /** The headlights, the indicators with the bulbs along the roof, and the rear lights. */
  readonly lamp: MeshStandardMaterial;
  readonly amber: MeshStandardMaterial;
  readonly tail: MeshStandardMaterial;
  /** Every board that `sign` has made: they glow a little more at night. */
  readonly signs: readonly MeshPhysicalMaterial[];
  /** A varnished board with a painted picture. */
  sign(picture: Texture): MeshPhysicalMaterial;
}

export type PaintedMesh = Mesh<BufferGeometry, MeshPhysicalMaterial>;

export interface Jeepney {
  /** All of it. This one stands on the road. */
  readonly root: Group;
  /** What leans on the springs: the body and the roof. */
  readonly car: Group;
  readonly body: Group;
  /** Lifts off as one piece. */
  readonly roof: Group;
  /** Front right, front left, rear right, rear left. */
  readonly wheels: readonly Group[];
  readonly materials: JeepneyMaterials;
  /** The painted parts that step back while the projects are on show. */
  readonly painted: {
    /** The yellow band under the roof, with the names of the stops. */
    readonly band: PaintedMesh;
    /** The same names in the yellow of the band, laid over them to hush them. */
    readonly hush: PaintedMesh;
    readonly side: PaintedMesh;
    /** The name on the side panel. */
    readonly name: PaintedMesh;
  };
  /** Where the bulbs along the edge of the roof are. */
  readonly bulbs: readonly (readonly [x: number, y: number, z: number])[];
}
