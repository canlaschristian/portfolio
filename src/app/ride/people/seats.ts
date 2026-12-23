import { PASSENGERS, quirk } from './cast';
import { SIDES, SIGN } from './figure/body';
import type { Look } from './figure/look';
import { Stance, relaxed } from './figure/stance';

/*
 * The sixteen seats: two benches along the sides of the jeepney, on which people face each other
 * across the aisle. Places are in the space of the jeepney, in metres, and the road is at height 0.
 */

/** How high the step at the back, the floor and the benches are. */
export const STEP = 0.425;
export const FLOOR = 0.645;
export const BENCH = 1.03;

/** The number of seats on each bench. */
export const ROWS = 8;

export interface Seat {
  /**
   * 0 to 15: the kerb side first, from the rear to the front. The names of the tools go by it too.
   */
  readonly number: number;
  /** Who sits there. */
  readonly passenger: Look;
  /** Where it is along the jeepney. */
  readonly x: number;
  /** 1 on the kerb side, -1 on the other side. */
  readonly side: 1 | -1;
  /** 0 is right behind the driver, 7 is next to the door. */
  readonly row: number;
  /** Whether they are one of the five who are already on board for the fare, and pass it on. */
  readonly passesFare: boolean;
  /** When it is their turn, from 0: for those five to have the fare, for the others to get on. */
  readonly order: number;
}

/** The seats of those five, in the order in which the fare reaches them. */
const FARE = [0, 10, 3, 13, 7];

export const SEATS: readonly Seat[] = arrange();

/** Who pays the fare, and gets off at the end. */
export const PAYER = SEATS[FARE[0]];

function arrange(): Seat[] {
  const places = ([1, -1] as const).flatMap((side) =>
    Array.from({ length: ROWS }, (_, i) => ({ side, row: ROWS - 1 - i })),
  );
  // Front seats fill first, so that nobody has to climb over anybody.
  const others = [...places.keys()]
    .filter((number) => !FARE.includes(number))
    .sort((a, b) => places[a].row - places[b].row);

  return places.map(({ side, row }, number) => {
    const passesFare = FARE.includes(number);
    return {
      number,
      passenger: PASSENGERS[number],
      x: 0.69 - (row + 0.5) * 0.4125, // Every seat is 0.4125 m wide.
      side,
      row,
      passesFare,
      order: (passesFare ? FARE : others).indexOf(number),
    };
  });
}

/** Sitting there with nothing to do. */
export function seated({ number, passenger, x, side }: Seat): Stance {
  const stance = relaxed();
  stance.hips.set(x, BENCH + 0.07 * passenger.size, side * 0.735);
  stance.heading = side > 0 ? Math.PI : 0; // Towards the aisle.
  stance.tilt = -0.07;
  stance.bow = 0.1 + 0.05 * quirk(number, 1);
  stance.gaze = stance.heading + 0.4 * quirk(number, 2);
  stance.nod = passenger.rest === 'phone' ? 0.42 : 0.06 + 0.08 * quirk(number, 3);
  stance.seated = 1;

  const apart = passenger.wears.includes('skirt') ? 0.062 : 0.085;
  SIDES.forEach((leg, i) => {
    const foot = stance.feet[leg];
    const fromMiddle = 0.385 + 0.035 * quirk(number, 4 + i);
    foot.at.set(x - side * SIGN[leg] * apart, FLOOR, side * fromMiddle);
    foot.heading = stance.heading + SIGN[leg] * 0.12;
  });
  return stance;
}
