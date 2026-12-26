import type { Group } from 'three';
import { smoothstep } from '../maths';
import { vec } from '../three-helpers';
import type { Frame, Stage } from '../types';
import { WAITING, quirk } from './cast';
import { SIDES, SIGN, STANDING } from './figure/body';
import { figures } from './figure/figures';
import type { Look } from './figure/look';
import { watch } from './figure/reaching';
import { Stance, Task, Y_AXIS, relaxed } from './figure/stance';

/** Somebody who waits for the jeepney at a stop. */
export interface Bystander {
  /** Where they stand, and the direction of the road there. */
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  /** Where the jeepney halts for them, in metres along the road. */
  readonly stop: number;
  /** Their place in the row at this stop. The first one, 0, hails the jeepney. */
  readonly order: number;
}

/**
 * The people at the stops. If there are more places than people in `WAITING`, it starts again.
 * `staying`: how much of them is there, 0 to 1. They leave when their ground does.
 */
export function bystanders(
  stage: Stage,
  places: readonly Bystander[],
): { readonly group: Group; update(f: Frame, staying: number): void } {
  const looks = places.map((_, i) => WAITING[i % WAITING.length]);
  const crowd = figures(looks, stage);

  return {
    group: crowd.group,
    update(f, staying) {
      places.forEach((place, i) => {
        const seen = visibility(place.stop - f.travelled) * staying;
        if (seen <= 0) {
          return;
        }
        const stance = waiting(place, i, looks[i]);
        stance.seen = seen;
        watch(stance, looks[i], vec(f.jeepney.x, 1.3, f.jeepney.z), 1);
        if (place.order === 0) {
          stance.hands.left = hailing(place, looks[i], f);
        }
        crowd.show(i, stance);
      });
      crowd.done();
    },
  };
}

/**
 * People fade in before the jeepney gets to them, and out behind it. `ahead`: how far it still has
 * to go.
 */
function visibility(ahead: number): number {
  return smoothstep(14, 9, ahead) * (1 - smoothstep(3, 7, -ahead));
}

/** Standing at the kerb, everybody a little differently. */
function waiting({ x, z, heading }: Bystander, person: number, { size }: Look): Stance {
  const stance = relaxed();
  stance.heading = Math.PI - heading + 0.3 * quirk(person, 7); // Towards the road.
  stance.hips.set(x, STANDING * size - 0.008, z);
  SIDES.forEach((side, i) => {
    const foot = stance.feet[side];
    foot.at
      .set(SIGN[side] * 0.085, 0, 0.03 * quirk(person, i))
      .applyAxisAngle(Y_AXIS, stance.heading)
      .add(vec(x, 0, z));
    foot.heading = stance.heading + SIGN[side] * 0.15;
  });
  return stance;
}

/** An arm out towards the jeepney, which goes down again once it has stopped. */
function hailing({ x, z, heading, stop }: Bystander, { size }: Look, f: Frame): Task {
  const ahead = stop - f.travelled;
  const out = vec(-0.75, 0.05, -0.66).normalize().applyAxisAngle(Y_AXIS, -heading);
  return {
    at: vec(x, (STANDING + 0.4) * size, z).addScaledVector(out, 0.5 * size),
    fingers: out,
    palm: vec(0, -1, 0),
    curl: 0.1,
    k: smoothstep(12, 8.5, ahead) * smoothstep(0.5, 2.2, ahead),
  };
}
