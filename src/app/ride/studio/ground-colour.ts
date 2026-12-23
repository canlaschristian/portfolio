import { Color } from 'three';
import { smoothstep } from '../maths';
import { PALETTE } from '../palette';
import { mixColours } from '../three-helpers';
import type { Frame, Shot } from '../types';
import { uniforms } from './uniforms';

/** The two colours that meet under the jeepney, and how far the second has taken over, 0 to 1. */
interface Ground {
  readonly from: string;
  readonly to: string;
  readonly share: number;
}

/** What `groundUnder` has to know about a moment of the ride. */
type Moment = Pick<Frame, 'x0' | 'x1' | 'x2' | 'x3' | 'x4' | 'field'> & {
  readonly shot: Pick<Shot, 'cy'>;
};

const grey = new Color();

/** The steel mirrors the ground: it takes on the colour of the section under the jeepney. */
export function mirrorGround(f: Frame): void {
  const { from, to, share } = groundUnder(f);
  const colour = mixColours(from, to, share, uniforms.uField.value);
  // A mirror image is a little duller than the thing itself.
  const brightness = colour.r * 0.3 + colour.g * 0.59 + colour.b * 0.11;
  colour.lerp(grey.setScalar(brightness), 0.2);
}

/**
 * Which colours are under the jeepney. The next section comes up the screen from below, so the
 * ground changes when the edge between the two sections passes the jeepney.
 */
export function groundUnder(f: Moment): Ground {
  const { teal, mango, pink, sky, cobalt } = PALETTE;
  const sections = [teal, mango, pink, f.field, sky, cobalt];
  /** How far down the screen the wheels are: a little below the point that the camera looks at. */
  const wheels = f.shot.cy + 0.08;
  let ground: Ground = { from: sections[0], to: sections[1], share: 0 };
  for (const [i, change] of [f.x0, f.x1, f.x2, f.x3, f.x4].entries()) {
    if (change > 0) {
      /** How far down the screen the edge is: 1 at the bottom, 0 at the top. */
      const edge = 1 - change;
      const share = smoothstep(-0.16, 0.16, wheels - edge);
      ground = { from: sections[i], to: sections[i + 1], share };
    }
  }
  return ground;
}
