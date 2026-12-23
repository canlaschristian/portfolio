import type { Vector3 } from 'three';
import { vec } from '../three-helpers';
import { SIDES, SIGN } from './figure/body';
import { GRIP, Stance, relaxed } from './figure/stance';
import { BENCH, FLOOR } from './seats';

/** The middle of the steering wheel. */
const WHEEL = vec(1.27, 1.33, -0.44);

/**
 * The way from there to a point on the rim. `around`: the angle from the top. The wheel is 0.19 m
 * in radius, and leans back.
 */
function rim(around: number): Vector3 {
  return vec(-0.091 * Math.cos(around), 0.167 * Math.cos(around), 0.19 * Math.sin(around));
}

/** At the wheel, a hand on either side of it. */
export function driving(): Stance {
  const stance = relaxed();
  stance.hips.set(1, BENCH + 0.07, -0.44);
  stance.heading = Math.PI / 2;
  stance.gaze = Math.PI / 2;
  stance.tilt = -0.05;
  stance.bow = 0.12;
  stance.seated = 1;

  for (const side of SIDES) {
    const toRim = rim(SIGN[side] * -1.15);
    const inwards = toRim.clone().normalize().negate();
    // Just outside the rim, and on the driver's side of it.
    const palm = WHEEL.clone()
      .add(toRim)
      .addScaledVector(inwards, -0.018)
      .add(vec(-0.013, -0.007, 0));
    stance.hands[side] = {
      at: palm,
      fingers: vec(0.85, 0.5, SIGN[side] * 0.1).normalize(),
      palm: inwards,
      curl: GRIP,
      k: 1,
    };
    const foot = stance.feet[side];
    foot.at.set(1.3, FLOOR, -0.44 - SIGN[side] * 0.09);
    foot.heading = Math.PI / 2;
  }
  return stance;
}
