import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Texture,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENAMEL } from '../palette';
import { uniforms } from '../studio/uniforms';
import { FULL_TURN, Place, SIDES } from './kit';

/*
 * The aerials, and the bunches of ribbon on the corners of the jeepney. They all move in the wind.
 * The graphics card does that, from three numbers that go with every corner of their shapes:
 *
 * - `uv.x`: a number between 0 and 1 of its own for every ribbon, so that no two move alike;
 * - `uv.y`: how far down the ribbon it is, from the knot (0) to the tip (1);
 * - `aWhip`: how far up an aerial it is, from the foot (0) to the tip (1).
 */

/** A bunch has one ribbon of each of these colours. */
const COLOURS = [
  ENAMEL.red,
  ENAMEL.yellow,
  ENAMEL.red,
  ENAMEL.cream,
  ENAMEL.yellow,
  ENAMEL.cobalt,
].map((colour) => new Color(colour));
const KNOT_COLOUR = new Color(ENAMEL.yellow);
const AERIAL_COLOUR = new Color('#aab0ba');

/** The `uv.x` of what is no ribbon. */
export const NO_RIBBON = -1;

interface Bunch {
  /** Where the knot is. */
  readonly at: Place;
  readonly length: number;
  /** Tied to the tip of an aerial, it swings with it. */
  readonly onAerial?: boolean;
}

type Aerial = readonly [foot: Place, middle: Place, tip: Place];

/** One on the left wing, and one beside the windscreen. */
// prettier-ignore
export const AERIALS: readonly Aerial[] = [
  [[2.62, 0.93, -0.86], [2.66, 1.4, -0.87], [2.66, 1.87, -0.9]],
  [[1.58, 1.34, 0.95], [1.61, 1.95, 1], [1.58, 2.52, 1.04]],
];

const BUNCHES_ON_BODY: readonly Bunch[] = [
  { at: [2.66, 1.875, -0.9], length: 0.29, onAerial: true },
  { at: [1.58, 2.525, 1.04], length: 0.42, onAerial: true },
  // On both sides one under the wing mirror, and one at the rear corner.
  ...SIDES.flatMap((side): Bunch[] => [
    { at: [1.655, 1.6, side * 1.175], length: 0.3 },
    { at: [-2.72, 1.885, side * 0.955], length: 0.4 },
  ]),
];

/** On the lower corners of the visor. */
const BUNCHES_ON_ROOF = SIDES.map((side): Bunch => ({
  at: [1.93, 1.915, side * 1.005],
  length: 0.25,
}));

const WIND_INPUTS = /* glsl */ `
uniform vec3 uWind;
attribute float aWhip;
`;

/**
 * Moves one corner. `uWind` is how far the ribbons stream back (x), their flutter (y), and how far
 * the aerials swing (z). The squares make them bend: without them they would turn like a stick.
 */
const BLOW = /* glsl */ `
float hang = uv.y * uv.y;
transformed += hang * vec3(
  -uWind.x * ( 0.75 + 0.5 * uv.x ),
  abs( uWind.x ) * 0.5,
  0.05 * sin( uWind.y + uv.x * 9.0 - uv.y * 4.0 ) * min( 1.0, abs( uWind.x ) * 5.0 )
) - aWhip * aWhip * vec3( uWind.z, uWind.z * uWind.z * 0.4, 0.0 );
`;

/** What aerials and ribbons are made of. `env`: what it reflects. */
export function ribbonMaterial(env: Texture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    side: DoubleSide,
    envMap: env,
    envMapIntensity: 0.5,
  });
  // Three.js writes the program for the graphics card. This puts the wind into it.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      WIND_INPUTS +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${BLOW}`);
  };
  // The name by which three.js finds the finished program again.
  material.customProgramCacheKey = () => 'ribbon';
  return material;
}

export function addBodyRibbons(body: Group, material: Material): void {
  addRibbons(body, material, BUNCHES_ON_BODY, AERIALS);
}

export function addRoofRibbons(roof: Group, material: Material): void {
  addRibbons(roof, material, BUNCHES_ON_ROOF);
}

function addRibbons(
  group: Group,
  material: Material,
  bunches: readonly Bunch[],
  aerials: readonly Aerial[] = [],
): void {
  const shapes = [
    ...bunches.flatMap((bunch, index) => bunchShapes(bunch, index)),
    ...aerials.map((aerial) => aerialShape(aerial)),
  ];
  const mesh = new Mesh(mergeGeometries(shapes), material);
  mesh.receiveShadow = true;
  // The wind blows them out of the space that three.js expects them in.
  mesh.frustumCulled = false;
  group.add(mesh);
}

/** The ribbons of a bunch, spread round the knot. `index`: its number, so that no two are alike. */
function bunchShapes({ at, length, onAerial }: Bunch, index: number): BufferGeometry[] {
  const whip = () => (onAerial ? 1 : 0);
  const ribbons = COLOURS.map((colour, i) => {
    const chance = looksRandom(index * 12.9 + i * 78.2);
    const own = length * (0.76 + 0.24 * chance);
    const ribbon = new PlaneGeometry(0.022, own, 1, 6)
      .translate(0, -own / 2, 0.012)
      .rotateX(-0.08 - 0.06 * chance)
      .rotateY((i / COLOURS.length) * FULL_TURN + chance)
      .translate(...at);
    return prepare(ribbon, colour, chance, whip);
  });
  const knot = new SphereGeometry(0.02, 10, 6).translate(...at);
  return [...ribbons, prepare(knot, KNOT_COLOUR, NO_RIBBON, whip)];
}

function aerialShape(aerial: Aerial): BufferGeometry {
  const curve = new CatmullRomCurve3(aerial.map((place) => new Vector3(...place)));
  const [[, footY], , [, tipY]] = aerial;
  const whip = (y: number) => (y - footY) / (tipY - footY);
  return prepare(new TubeGeometry(curve, 14, 0.007, 6), AERIAL_COLOUR, NO_RIBBON, whip);
}

/**
 * Gives a shape its colour and the numbers for the wind. `whip`: how far up an aerial the height
 * `y` is.
 */
function prepare(
  shape: BufferGeometry,
  colour: Color,
  ribbon: number,
  whip: (y: number) => number,
): BufferGeometry {
  const position = shape.getAttribute('position');
  const uv = shape.getAttribute('uv');
  const colours = new Float32Array(position.count * 3);
  const whips = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    colour.toArray(colours, i * 3);
    whips[i] = whip(position.getY(i));
    uv.setXY(i, ribbon, ribbon === NO_RIBBON ? 0 : 1 - uv.getY(i));
  }
  shape.setAttribute('color', new BufferAttribute(colours, 3));
  shape.setAttribute('aWhip', new BufferAttribute(whips, 1));
  return shape.toNonIndexed();
}

/** A number from 0 to 1 that looks random, but is the same at every visit. */
function looksRandom(seed: number): number {
  return Math.abs(Math.sin(seed) * 43758.5) % 1;
}
