import { Group, Quaternion } from 'three';
import { stepOf } from '../fare/timing';
import { approach, smoothstep } from '../maths';
import { wide } from '../media';
import type { Page } from '../page';
import { vec } from '../three-helpers';
import type { Frame, Jeepney, Stage } from '../types';
import { Way, arrival, boarding, departure, leaving } from './boarding';
import { DRIVER, PASSENGERS } from './cast';
import { driving } from './driving';
import { DRIVERS_TURN, passFare } from './fare-hands';
import { figures } from './figure/figures';
import type { Look } from './figure/look';
import { reachFor, watch } from './figure/reaching';
import { GRIP, Hold, Stance, X_AXIS, Z_AXIS } from './figure/stance';
import { fitTwoLines, placeSeatNames } from './seat-names';
import { PAYER, ROWS, SEATS, Seat, seated } from './seats';

/*
 * Everybody in the jeepney: sixteen passengers and the driver.
 *
 * In every frame each of them gets a stance, which says where the hips, the hands and the feet are.
 * The rest follows from that. This folder has three layers:
 *
 *   - the files here say who the people are (`cast.ts`), where they are and what they do,
 *   - `figure/` finds the bones for a stance and draws the people,
 *   - `wardrobe/` makes the shapes that they are put together from.
 */

/** The driver comes after the passengers. */
const DRIVER_NUMBER = PASSENGERS.length;

export function passengers(stage: Stage, { car }: Jeepney, page: Page) {
  const crew = figures([...PASSENGERS, DRIVER], stage);
  car.add(crew.group);
  /** How far the jeepney dips when it brakes, as each row of seats feels it. */
  const jolts = Array.from({ length: ROWS }, () => 0);

  return {
    update(f: Frame): void {
      // The jolt runs down the benches from the driver to the door.
      jolts.forEach((jolt, row) => {
        const ahead = row === 0 ? f.pitch : jolts[row - 1];
        jolts[row] = f.dt ? approach(jolt, ahead, 26, f.dt) : 0;
      });

      for (const seat of SEATS) {
        const stance = passengerAt(seat, f, jolts[seat.row]);
        if (stance) {
          crew.show(seat.number, stance);
        }
      }
      crew.show(DRIVER_NUMBER, driverAt(f));
      crew.done();
      bounce(car, f);
    },

    /** Places the words of the section Tools, which go by the seats. */
    lay(): void {
      placeSeatNames(page);
      fitTwoLines(page);
    },
  };
}

/** What a passenger does at this moment; `null` while they are not here. */
function passengerAt(seat: Seat, f: Frame, jolt: number): Stance | null {
  const stance = comingOrGoing(seat, f);
  if (!stance) {
    return null;
  }
  const look = seat.passenger;
  stance.sway.copy(leanBy(jolt * 3.4 * stance.seated, f.roll * 2.2 * stance.seated));

  const care = careForFare(f);
  if (seat.passesFare && care > 0) {
    watch(stance, look, f.coin, care);
    // The hand on the side of the door takes it, the one on the side of the driver gives it.
    const takes = seat.side > 0 ? 'left' : 'right';
    passFare(stance, look, { turn: seat.order, takes, u: stepOf(f), care });
  }
  if (look.grip) {
    holdOn(stance, look);
  }
  if (seat !== PAYER && seat.row > 4) {
    // Those near the door look round when somebody gets off.
    watch(stance, look, BACK_STEP, 0.8 * smoothstep(0.1, 0.5, departure(f)));
  }
  return stance;
}

/** Getting on, sitting there, or getting off. */
function comingOrGoing(seat: Seat, f: Frame): Stance | null {
  const leaves = departure(f);
  if (seat === PAYER && leaves > 0) {
    return leaving(leaves);
  }
  const k = arrival(seat, f);
  return k < 1 ? boarding(seat, wayIn(f), k) : seated(seat);
}

/**
 * On a tall screen the text stands behind the jeepney, so everybody but the first five comes along
 * the kerb.
 */
function wayIn({ x1 }: Frame): Way {
  return wide.matches || x1 === 0 ? 'fromBehind' : 'alongKerb';
}

/** The face of somebody who stands on the step at the back. */
const BACK_STEP = vec(-2.8, 1.6, 0.05);

/** The driver has both hands on the wheel, and takes one off it for the fare. */
function driverAt(f: Frame): Stance {
  const stance = driving();
  stance.sway.copy(leanBy(f.pitch * 2.4, f.roll * 2));

  const care = careForFare(f);
  const u = stepOf(f);
  watch(stance, DRIVER, f.coin, care * smoothstep(3.8, 4.5, u));
  if (care > 0) {
    passFare(stance, DRIVER, { turn: DRIVERS_TURN, takes: 'right', u, care });
  }
  return stance;
}

/** How much everybody cares about the fare, 0 to 1. It is on its way in the section What I do. */
function careForFare({ x0, x1 }: Frame): number {
  return smoothstep(0.86, 0.96, x0) * (1 - smoothstep(0.04, 0.16, x1));
}

/** The rail next to the door, on the far side. */
const RAIL: Hold = {
  at: vec(-2.74, 1.5, -0.41),
  fingers: vec(-0.6, 0.35, 0.72).normalize(),
  palm: vec(-0.7, 0, -0.7),
  curl: GRIP,
};

/** The passenger next to the door holds on to the rail as soon as they sit. */
function holdOn(stance: Stance, look: Look): void {
  const k = smoothstep(0.6, 1, stance.seated);
  stance.hands.right = { ...RAIL, k };
  reachFor(stance, look, 'right', RAIL, k);
}

/** A lean in the space of the jeepney: + is towards the rear, and towards the kerb. */
function leanBy(rearwards: number, aside: number): Quaternion {
  const back = new Quaternion().setFromAxisAngle(Z_AXIS, rearwards);
  return new Quaternion().setFromAxisAngle(X_AXIS, aside).multiply(back);
}

/** The springs feel each one sit down: the jeepney goes down on that side, and swings out. */
function bounce(car: Group, f: Frame): void {
  let sink = 0;
  let tip = 0;
  for (const seat of SEATS) {
    const since = arrival(seat, f) - 1;
    if (since > 0 && since < 1) {
      const bob = Math.exp(-5 * since) * Math.sin(12 * since);
      sink += bob;
      tip += bob * seat.side;
    }
  }
  car.position.y -= sink * 0.035;
  car.rotation.x += tip * 0.035;
}
