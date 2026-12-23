import { PASSENGERS } from './cast';
import { SEATS } from './seats';

describe('the seats', () => {
  it('gives everybody a seat of their own', () => {
    const places = new Set(SEATS.map(({ x, side }) => `${x}, ${side}`));

    expect(places.size).toBe(PASSENGERS.length);
    expect(SEATS.map(({ passenger }) => passenger)).toEqual(PASSENGERS);
  });

  it('fills from the front, so that nobody has to climb over anybody', () => {
    const rows = SEATS.filter(({ passesFare }) => !passesFare)
      .sort((a, b) => a.order - b.order)
      .map(({ row }) => row);

    expect(rows).toEqual([...rows].sort((a, b) => a - b));
  });
});
