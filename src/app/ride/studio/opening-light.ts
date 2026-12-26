import type { WebGLRenderer } from 'three';
import { layout } from '../layout';
import type { Opening } from '../opening';
import { uniforms } from './uniforms';

/*
 * The light that runs along the jeepney in the opening, from the back to the front. Behind it the
 * jeepney is made of steel. Ahead of it nothing is drawn yet, so the drawing of the loading screen
 * still shows there.
 */

/** How far ahead of the light the steel fades out, in metres. */
const SEAM = 0.32;

/** Up to here there is something of the jeepney, with the halos of its headlights: also in metres. */
const FRONT_END = 3.6;

/** For the shaders: right behind the light everything glows. */
export const GLOW = /* glsl */ `
#ifdef ENVMAP_TYPE_CUBE_UV
  float ahead = -99.0;
  if ( uLight > -90.0 ) {
    ahead = onCar( worldPos().xz ).x - uLight;
    float glow = pow( smoothstep( -0.75, 0.0, ahead ), 1.6 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.25, 1.12, 0.86 ), glow );
  }
#endif
`;

/** And ahead of it everything fades out: the finished colour, and what covers the page with it. */
export const FADE_AHEAD = /* glsl */ `
#ifdef ENVMAP_TYPE_CUBE_UV
  if ( uLight > -90.0 ) {
    gl_FragColor *= 1.0 - smoothstep( 0.0, ${SEAM.toFixed(2)}, ahead );
  }
#endif
`;

/**
 * Before a picture is drawn: tells the shaders where the light is. What has a shader of its own,
 * such as the glass and the ribbons, is simply cut off where the steel ends.
 */
export function followLight(gl: WebGLRenderer, opening: Opening | null): void {
  const { drawing, tallHeight } = layout;
  uniforms.uLight.value = opening?.light ?? -99;
  gl.setScissorTest(false);
  if (opening && drawing && opening.light + SEAM < FRONT_END) {
    gl.clear();
    const end = drawing.x + (opening.light + SEAM) * drawing.scale;
    gl.setScissor(0, 0, Math.max(0, end), tallHeight);
    gl.setScissorTest(true);
  }
}
