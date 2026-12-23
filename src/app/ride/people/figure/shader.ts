import type { Material, Texture } from 'three';
import { SLOTS, Slot } from './look';
import { CELLS_PER_BONE, FIRST_SLOT, SEEN } from './table';

/*
 * The part that the graphics card does.
 *
 * It runs two small programs, written in a language called GLSL: the first one for every point of a
 * shape, to find out where it is on the screen, and the second one for every pixel, to find out its
 * colour. Three.js writes them from pieces such as `#include <begin_vertex>`. Some of these pieces
 * are replaced here, so that every point is moved by its bones, and gets its colour, as the table
 * says in the row of whoever is drawn; see `table.ts`.
 *
 * What begins with `a` belongs to a point, `v` is handed on from the points to the pixels between
 * them, and `u` is the same for everything.
 */

const HAIR: readonly Slot[] = ['hair', 'bun', 'tail'];

/** 1 for a point of the hair, else 0. */
const IS_HAIR = HAIR.map(isSlot).join(' + ');

function isSlot(slot: Slot): string {
  return `float( int( aRig.w + 0.5 ) == ${SLOTS.indexOf(slot)} )`;
}

const POINT_START = /* glsl */ `
attribute vec4 aRig;  // the numbers of two bones, how much the second one counts, and the slot
attribute float aWho; // the row of the table
uniform highp sampler2D uTable;

varying vec4 vWear;   // the colour of the slot, and how rough it is
varying vec4 vPoint;  // the point on the body, and 1 if it is hair
varying float vSeen;  // how much of this person can be seen

vec4 cell( float column ) {
  return texelFetch( uTable, ivec2( int( column + 0.5 ), int( aWho + 0.5 ) ), 0 );
}

void main() {
  // The three rows of the matrix that moves this point: those of its bone, or a mixture of two.
  vec4 rowX = cell( aRig.x * ${CELLS_PER_BONE}.0 );
  vec4 rowY = cell( aRig.x * ${CELLS_PER_BONE}.0 + 1.0 );
  vec4 rowZ = cell( aRig.x * ${CELLS_PER_BONE}.0 + 2.0 );
  if ( aRig.z > 0.0 ) {
    rowX = mix( rowX, cell( aRig.y * ${CELLS_PER_BONE}.0 ), aRig.z );
    rowY = mix( rowY, cell( aRig.y * ${CELLS_PER_BONE}.0 + 1.0 ), aRig.z );
    rowZ = mix( rowZ, cell( aRig.y * ${CELLS_PER_BONE}.0 + 2.0 ), aRig.z );
  }
  vWear = cell( ${FIRST_SLOT}.0 + aRig.w );
  vPoint = vec4( position, ${IS_HAIR} );
  vSeen = cell( ${SEEN}.0 ).x;
`;

/** Which way the surface looks. The light needs to know. */
const POINT_NORMAL = /* glsl */ `
vec3 objectNormal = vec3(
  dot( rowX.xyz, normal ),
  dot( rowY.xyz, normal ),
  dot( rowZ.xyz, normal )
);
`;

const POINT_PLACE = /* glsl */ `
vec4 onBody = vec4( position, 1.0 );
vec3 transformed = vec3( dot( rowX, onBody ), dot( rowY, onBody ), dot( rowZ, onBody ) );
if ( vWear.a == 0.0 ) {
  transformed = vec3( 0.0 ); // No colour, so it is not worn. All its points go to one place.
}
`;

/** Whoever comes or goes is drawn through a fine screen: some of the pixels are left out. */
const PIXEL_START = /* glsl */ `
varying vec4 vWear;
varying vec4 vPoint;
varying float vSeen;

void main() {
  float grain = fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) );
  if ( grain >= vSeen ) discard;
`;

/**
 * Hair has fine strands, which run down from the crown. They fade out where they would be finer
 * than a pixel.
 */
const PIXEL_COLOUR = /* glsl */ `
float across = atan( vPoint.x, vPoint.z + 0.012 ) * 34.0 + sin( vPoint.y * 34.0 ) * 1.4;
float strand = vPoint.w * ( sin( across ) + 0.6 * sin( across * 2.5 + 1.0 ) )
  * ( 1.0 - smoothstep( 0.5, 1.6, fwidth( across ) ) );
diffuseColor.rgb *= vWear.rgb * ( 1.0 + 0.3 * strand );
`;

const PIXEL_ROUGHNESS = /* glsl */ `
float roughnessFactor = vWear.a + 0.08 * strand;
`;

/**
 * At night the row of bulbs over the door lights whoever stands on the step at the back.
 * `worldPos`, `onCar`, `turnToCar` and `down` come from `studio/studio-light.glsl.ts`.
 */
const PIXEL_LIGHT = /* glsl */ `
#include <lights_fragment_end>
#ifdef ENVMAP_TYPE_CUBE_UV
if ( uNight > 0.0 ) {
  vec3 world = worldPos();
  vec3 worldFacing = inverseTransformDirection( normal, viewMatrix );

  // The place of this point, the way it faces, and the way to the bulbs, all as the jeepney sees
  // them: x runs along it, y up, and z across it.
  vec2 place = onCar( world.xz );
  vec2 turned = turnToCar( worldFacing.xz );
  vec3 facing = vec3( turned.x, worldFacing.y, turned.y );
  vec3 toBulbs = vec3(
    -3.3 - place.x,
    2.1 - world.y,
    0.5 * clamp( place.y, -0.8, 0.8 ) - place.y
  );

  // What faces the bulbs gets more of their light, and what is further away gets less.
  float squaredDistance = dot( toBulbs, toBulbs );
  float facesThem = max( dot( facing, toBulbs ) / sqrt( squaredDistance ), 0.0 );
  reflectedLight.directDiffuse += diffuseColor.rgb * uNight * down( -2.8, -2.55, place.x )
    * vec3( 1.0, 0.8, 0.55 ) * 1.5 * ( 0.35 + 0.65 * facesThem ) / ( squaredDistance + 0.55 );
}
#endif
`;

/** Lets a material draw people: it bends and colours the shapes as the table says. */
export function bendable<M extends Material>(material: M, table: Texture): M {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, gl) => {
    before.call(material, shader, gl);
    shader.uniforms['uTable'] = { value: table };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', POINT_START)
      .replace('#include <beginnormal_vertex>', POINT_NORMAL)
      .replace('#include <begin_vertex>', POINT_PLACE);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', PIXEL_START)
      .replace('#include <color_fragment>', PIXEL_COLOUR)
      .replace('#include <roughnessmap_fragment>', PIXEL_ROUGHNESS)
      .replace('#include <lights_fragment_end>', PIXEL_LIGHT);
  };
  // Materials with the same key share their programs, so that fewer have to be built.
  material.customProgramCacheKey = () => 'people';
  return material;
}
