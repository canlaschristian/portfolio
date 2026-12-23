/**
 * The last thing that happens to a colour before it is shown. Light can be brighter than a screen,
 * so it has to be fitted to it. This is the "PBR Neutral" tone mapping of the Khronos Group: paint
 * comes out as it was chosen, so the red on the jeepney is the red on the page, and only the
 * highlights are squeezed.
 *
 * Three.js has it built in as `NeutralToneMapping` since version 0.162, so with an update this file
 * can go. In 0.160 it takes the place that is kept free for a tone mapping of one's own.
 */
export const NEUTRAL_TONE_MAPPING = /* glsl */ `
vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;

  // Even paint mirrors four percent of the light, which lies over its colour like a veil.
  float darkest = min( color.r, min( color.g, color.b ) );
  color -= darkest < 0.08 ? darkest - 6.25 * darkest * darkest : 0.04;

  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < 0.76 ) return color;

  // What is brighter than that shares the room that is left, and turns whiter the brighter it is.
  float newPeak = 1.0 - 0.0576 / ( peak - 0.52 );
  color = color * newPeak / peak;
  float whiter = 1.0 - 1.0 / ( 0.15 * ( peak - newPeak ) + 1.0 );
  return mix( color, vec3( newPeak ), whiter );
}
`;
