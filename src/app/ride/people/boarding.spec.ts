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

  it('is over for five before the ride begins, because the loading screen shows it', () => {
    const start = { x1: 0, x2: 0, d2: 0 };

    const seated = SEATS.filter((seat) => arrival(seat, start) >= 1);

    expect(seated).toEqual(SEATS.filter(({ passesFare }) => passesFare));
    expect(seated.length).toBe(5);
  });

  it('is over for the others in time for the names of the tools', () => {
    const toolsAreRead = { x1: 1, x2: 0, d2: 1 };

    for (const seat of SEATS) {
      expect(arrival(seat, toolsAreRead)).toBeGreaterThanOrEqual(1);
    }
  });
});
