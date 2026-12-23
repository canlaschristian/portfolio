import { landingAt, progress } from './landing';

describe('a landing', () => {
  const moments = Array.from({ length: 101 }, (_, i) => i / 100);

  it('starts a metre above the deck and ends upright, tied down and at rest', () => {
    expect(landingAt(0).height).toBe(1);
    expect(landingAt(1)).toEqual({ height: 0, tilt: 0, size: 1, tied: true, push: 0 });
  });

  it('never goes through the deck', () => {
    expect(moments.filter((k) => landingAt(k).height < 0)).toEqual([]);
  });

  it('brings the ropes only when the piece is on the deck', () => {
    const tiedInTheAir = moments.map(landingAt).filter(({ tied, height }) => tied && height > 0.01);

    expect(tiedInTheAir).toEqual([]);
  });

  it('is over just before the jeepney stands at its stop', () => {
    expect(progress(0.24, 0.285, 0.045)).toBeCloseTo(0);
    expect(progress(0.28, 0.285, 0.045)).toBeLessThan(1);
    expect(progress(0.283, 0.285, 0.045)).toBe(1);
  });
});
