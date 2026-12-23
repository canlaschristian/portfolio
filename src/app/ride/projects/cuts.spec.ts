import { chooseCut } from './cuts';

describe('chooseCut', () => {
  /** A picture that has `room` pixels below the heading, and shows the jeepney down to 1.3 metres. */
  const picture = (room: number) => (top: number) => Math.min(400, room / (top - 1.3));

  it('shows the load on the roof when there is room for it', () => {
    expect(chooseCut(picture(600))).toEqual({ top: 2.63, scale: 400 });
  });

  it('gives up the load, and then the roof, before the windows get too small', () => {
    const [much, less, little] = [600, 300, 200].map((room) => chooseCut(picture(room)).top);
    expect(less).toBeLessThan(much);
    expect(little).toBeLessThan(less);
  });

  it('answers even when there is no room at all', () => {
    expect(chooseCut(picture(-50)).top).toBeGreaterThan(0);
  });
});
