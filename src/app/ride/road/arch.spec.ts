import { uprightness } from './arch';

describe('uprightness', () => {
  it('has an arch up before the jeepney gets there, and leaves it up behind it', () => {
    const farAway = 20;
    expect(uprightness(farAway)).toBe(0);
    for (const metresToTheStop of [8, 6, 0, -10, -20]) {
      expect(uprightness(metresToTheStop)).toBe(1);
    }
  });
});
