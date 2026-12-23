import { arrival, boarding } from './boarding';
import { SIDES } from './figure/body';
import { SEATS, seated } from './seats';

describe('getting on', () => {
  it('ends in the right seat, without a jump', () => {
    for (const way of ['fromBehind', 'alongKerb'] as const) {
      for (const seat of SEATS) {
        const arrived = boarding(seat, way, 1);
        const sits = seated(seat);

        expect(arrived?.hips.distanceTo(sits.hips)).toBeCloseTo(0);
        expect(arrived?.heading).toBeCloseTo(sits.heading);
        for (const side of SIDES) {
          expect(arrived?.feet[side].at.distanceTo(sits.feet[side].at)).toBeCloseTo(0);
        }
      }
    }
  });

  it('is over in time: for the fare, and for the names of the tools', () => {
    const fareIsPaid = { x0: 0.86, x1: 0, x2: 0, d2: 0 };
    const toolsAreRead = { x0: 1, x1: 1, x2: 0, d2: 1 };

    for (const seat of SEATS) {
      const moment = seat.passesFare ? fareIsPaid : toolsAreRead;
      expect(arrival(seat, moment)).toBeGreaterThanOrEqual(1);
    }
  });
});
