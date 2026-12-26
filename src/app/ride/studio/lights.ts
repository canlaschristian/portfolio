import { lerp } from '../maths';
import type { Frame, Jeepney, Stage } from '../types';
import { bulbs } from './bulbs';
import { mirrorGround } from './ground-colour';
import { groundLight } from './ground-light';
import { lamps } from './lamps';
import { followLight } from './opening-light';
import { sunlight } from './sun';
import { uniforms } from './uniforms';

/** All the light of the ride: from mid-morning to the evening, and at night in the last scene. */
export function lights({ gl, scene }: Stage, jeepney: Jeepney): { update(f: Frame): void } {
  const parts = [sunlight(scene), groundLight(jeepney), lamps(jeepney), bulbs(jeepney)];
  return {
    update(f) {
      for (const part of parts) {
        part.update(f);
      }
      lightStudio(f);
      mirrorGround(f);
      followLight(gl, f.opening);
    },
  };
}

/** The studio that the steel mirrors. Its lights go down at night. */
function lightStudio({ night, sweep }: Frame): void {
  uniforms.uNight.value = night;
  uniforms.uEnv.value = lerp(1, 0.2, night);
  uniforms.uTubes.value = lerp(1, 0.05, night);
  uniforms.uSweep.value = sweep;
}
