import {
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ShaderChunk,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { FADE_AHEAD, GLOW } from './opening-light';
import { lit } from './shaders';
import { NEUTRAL_TONE_MAPPING } from './tone-mapping.glsl';

describe('lit', () => {
  /** The shader of a material, as it is after `lit` has changed it. */
  function changedShader() {
    const { vertexShader, fragmentShader } = ShaderLib.physical;
    const shader = { uniforms: {}, vertexShader, fragmentShader };
    // Three.js hands over much more than this, but `lit` has no use for the rest.
    lit(new MeshPhysicalMaterial()).onBeforeCompile(
      shader as unknown as WebGLProgramParametersWithUniforms,
      {} as WebGLRenderer,
    );
    return shader;
  }

  it('still finds the places in the shaders of Three.js where its code belongs', () => {
    // An update could rename a piece. Nothing would complain, only the steel would look dull.
    const shader = changedShader();

    expect(shader.vertexShader).toContain('vOP = position;');
    expect(shader.fragmentShader).toContain('vec3 warp( vec3 normal )');
    expect(shader.fragmentShader).toContain('normal = warp( normal );');
    expect(shader.fragmentShader).toContain('#include <envmap_physical_pars_fragment>');
    expect(ShaderChunk.tonemapping_pars_fragment).toContain(NEUTRAL_TONE_MAPPING);
  });

  it('lets the light of the opening glow like any other, and cuts off the finished colour', () => {
    const { fragmentShader } = changedShader();

    const places = [
      '<opaque_fragment>',
      GLOW,
      '<tonemapping_fragment>',
      '<colorspace_fragment>',
      FADE_AHEAD,
    ].map((piece) => fragmentShader.indexOf(piece));

    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it('lets a flat and a bent sheet share one program, so that the ride can start sooner', () => {
    const flat = lit(new MeshStandardMaterial());
    const bent = lit(new MeshStandardMaterial(), 0.05);

    expect(bent.customProgramCacheKey()).toBe(flat.customProgramCacheKey());
  });
});
