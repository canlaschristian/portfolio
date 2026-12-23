import { clamp, smoothstep } from '../maths';
import type { Frame } from '../types';

/* When the rain covers come down, and when each of them goes up again. */

/** From this moment of the change to Projects on, the covers hide whatever is behind them. */
export const COVERS_DOWN = 0.74;

/**
 * How far cover `i` is open: 0 when it is down, 1 when it is rolled up under the roof. They all come
 * down while Projects comes up the screen, and go up one after another as the visitor scrolls on.
 */
export function howFarOpen(
  i: number,
  { x3, d4 }: Pick<Frame, 'x3' | 'd4'>,
  isWide: boolean,
): number {
  const notYetDown = 1 - smoothstep(0.4, 0.75, x3);
  // On a tall screen they wait for the camera, which goes from window to window.
  const upAgain = isWide
    ? smoothstep(0.04 + i * 0.29, 0.3 + i * 0.29, d4)
    : smoothstep(0.14 + i * 0.26, 0.32 + i * 0.26, d4);
  return clamp(notYetDown + upAgain);
}
