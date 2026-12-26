import { ShaderChunk, type MeshStandardMaterial } from 'three';
import { FADE_AHEAD, GLOW } from './opening-light';
import { STUDIO_LIGHT } from './studio-light.glsl';
import { NEUTRAL_TONE_MAPPING } from './tone-mapping.glsl';
import { uniforms } from './uniforms';

/*
 * What makes steel look like steel.
 *
 * Every material has a shader: a small program that the graphics card runs for each pixel, to find
 * out its colour. Three.js puts it together from pieces, which it keeps in `ShaderChunk`. Two of
 * them are replaced here for all materials, as soon as this file is imported: how the light of the
 * studio is seen, and how a colour is fitted to the screen in the end.
 */
ShaderChunk.envmap_physical_pars_fragment = STUDIO_LIGHT;
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  NEUTRAL_TONE_MAPPING,
);

/**
 * What the corners of a shape hand on to the pixels between them: the place on the shape, and
 * whether the surface looks up or down there (1), or to the side (0).
 */
const PLACE_ON_SHAPE = /* glsl */ `
varying vec3 vOP;
varying float vUp;
`;

const HAND_ON_PLACE = /* glsl */ `
vOP = position;
vUp = abs( normal.y );
`;

/**
 * A pressed sheet is never quite flat. This tilts the surface a little to and fro, in long waves,
 * so that what it mirrors gets curves. Sheets that lie flat, such as the roof, get less of it.
 */
const WARP = /* glsl */ `
uniform float uBend;

vec3 warp( vec3 normal ) {
  vec3 tilt = uBend * vec3(
    sin( vOP.x * 2.6 + vOP.y * 2.1 ),
    sin( vOP.y * 5.3 + vOP.x * 1.7 + vOP.z * 2.0 ),
    sin( vOP.z * 3.1 + vOP.x * 2.3 + vOP.y )
  );
  tilt *= 1.0 - 0.75 * smoothstep( 0.8, 0.97, vUp );
  return normalize( normal + mat3( viewMatrix ) * tilt );
}
`;

/**
 * Gives a material the light of this scene.
 *
 * `bend`: how far a pressed sheet of metal is from flat. That is what makes it read as steel.
 *
 * All these materials share the same shader code and differ only in their numbers. So the graphics
 * driver has fewer programs to build before the ride can start.
 */
export function lit<M extends MeshStandardMaterial>(material: M, bend = 0): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uBend: { value: bend } });

    // The vertex shader runs for every corner of a shape, the fragment shader for every pixel.
    shader.vertexShader = addAfter('common', PLACE_ON_SHAPE, shader.vertexShader);
    shader.vertexShader = addAfter('begin_vertex', HAND_ON_PLACE, shader.vertexShader);
    shader.fragmentShader = addAfter('common', PLACE_ON_SHAPE + WARP, shader.fragmentShader);
    shader.fragmentShader = addAfter(
      'normal_fragment_maps',
      'normal = warp( normal );',
      shader.fragmentShader,
    );
    shader.fragmentShader = addAfter('opaque_fragment', GLOW, shader.fragmentShader);
    shader.fragmentShader = addAfter('colorspace_fragment', FADE_AHEAD, shader.fragmentShader);
  };
  // The name by which Three.js finds the finished program again.
  material.customProgramCacheKey = () => 'lit';
  return material;
}

/** Puts `code` into a shader, right after one of the pieces of Three.js. */
function addAfter(piece: string, code: string, shader: string): string {
  return shader.replace(`#include <${piece}>`, `#include <${piece}>\n${code}`);
}
