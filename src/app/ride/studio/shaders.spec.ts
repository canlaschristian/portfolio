import {
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  ShaderChunk,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { lit } from './shaders';
import { NEUTRAL_TONE_MAPPING } from './tone-mapping.glsl';

describe('lit', () => {
  it('still finds the places in the shaders of Three.js where its code belongs', () => {
    // An update could rename a piece. Nothing would complain, only the steel would look dull.
    const { vertexShader, fragmentShader } = ShaderLib.physical;
    const shader = { uniforms: {}, vertexShader, fragmentShader };
    // Three.js hands over much more than this, but `lit` has no use for the rest.
    lit(new MeshPhysicalMaterial()).onBeforeCompile(
      shader as unknown as WebGLProgramParametersWithUniforms,
      {} as WebGLRenderer,
    );

    expect(shader.vertexShader).toContain('vOP = position;');
    expect(shader.fragmentShader).toContain('vec3 warp( vec3 normal )');
    expect(shader.fragmentShader).toContain('normal = warp( normal );');
    expect(shader.fragmentShader).toContain('#include <envmap_physical_pars_fragment>');
    expect(ShaderChunk.tonemapping_pars_fragment).toContain(NEUTRAL_TONE_MAPPING);
  });

  it('lets a flat and a bent sheet share one program, so that the ride can start sooner', () => {
    const flat = lit(new MeshStandardMaterial());
    const bent = lit(new MeshStandardMaterial(), 0.05);

    expect(bent.customProgramCacheKey()).toBe(flat.customProgramCacheKey());
  });
});
