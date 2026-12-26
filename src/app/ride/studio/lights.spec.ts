import { rad } from '../maths';
import { PALETTE } from '../palette';
import { brightness } from './bulbs';
import { groundUnder } from './ground-colour';
import { lampLightAt } from './ground-light';
import { shadowView } from './sun';

describe('groundUnder', () => {
  const start = { ground: [0, 0, 0, 0, 0], field: '#123456', shot: { cy: 0.5 } };

  it('keeps the colour of a section until the next one reaches the jeepney', () => {
    // The edge is far below the jeepney, then in the middle of it, and then far above it.
    const [before, between, after] = [0.1, 0.42, 0.9].map((x1) =>
      groundUnder({ ...start, ground: [1, x1, 0, 0, 0] }),
    );

    expect(before).toEqual({ from: PALETTE.mango, to: PALETTE.pink, share: 0 });
    expect(between.share).toBeCloseTo(0.5);
    expect(after.share).toBe(1);
  });

  it('shows the colour of the town while the jeepney is on the road', () => {
    const { to, share } = groundUnder({ ...start, ground: [1, 1, 1, 0, 0] });

    expect(to).toBe('#123456');
    expect(share).toBe(1);
  });
});

describe('shadowView', () => {
  it('loses the shadow of the roof when the roof lifts off', () => {
    const { near } = shadowView({ x2: 0, x3: 0 });
    /** How far something is from the sun, which stands 26 metres away and 54 degrees high. */
    const fromTheSun = (height: number) => 26 - height * Math.sin(rad(54));

    expect(fromTheSun(2.4)).toBeGreaterThan(near);
    expect(fromTheSun(2.4 + 7)).toBeLessThan(near);
  });
});

describe('lampLightAt', () => {
  it('leaves the far side dark, where the text stands', () => {
    const strength = (z: number) => lampLightAt(0, z)[3];

    expect(strength(1.5)).toBeGreaterThan(0.1);
    expect(strength(-1.5)).toBeLessThan(0.01);
  });
});

describe('brightness', () => {
  it('switches the bulbs on one after another, from the front to the back', () => {
    const [front, middle, back] = [1.4, -0.7, -2.7];

    expect([front, middle, back].map((x) => brightness(x, 0.3))).toEqual([0, 0, 0]);
    expect(brightness(front, 0.6)).toBeGreaterThan(brightness(middle, 0.6));
    expect(brightness(middle, 0.7)).toBeGreaterThan(brightness(back, 0.7));
    expect([front, middle, back].map((x) => brightness(x, 1))).toEqual([1, 1, 1]);
  });
});
