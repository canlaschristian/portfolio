import { DRIVER } from './cast';
import { driving } from './driving';
import { DRIVERS_TURN, passFare } from './fare-hands';
import { COIN, fareWay } from './fare-way';
import { SEATS, seated } from './seats';

describe('passing on the fare', () => {
  /** Everybody whose hands the fare goes through, when it has come as far as `u`. */
  const chain = (u: number) => {
    const five = SEATS.filter(({ passesFare }) => passesFare).map((seat) => {
      const stance = seated(seat);
      passFare(stance, seat.passenger, { turn: seat.order, takes: 'left', u, care: 1 });
      return stance;
    });
    const driver = driving();
    passFare(driver, DRIVER, { turn: DRIVERS_TURN, takes: 'right', u, care: 1 });
    return [...five, driver];
  };

  it('always has a hand under the coin, from the passenger who pays to the tray', () => {
    for (let u = 0; u <= 6; u += 0.02) {
      const distances = chain(u)
        .flatMap(({ hands }) => [hands.left, hands.right])
        .filter((hand) => hand !== null)
        .filter(({ k }) => k > 0.99) // The others are still on their way.
        .map(({ at }) => at.distanceTo(fareWay(u)));

      expect(Math.min(...distances)).toBeLessThan(COIN + 0.03);
    }
  });
});
