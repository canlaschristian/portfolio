import { fareAt, labelStrengths, stepOf } from './timing';

describe('the fare', () => {
  /** From the start of the section to its end. */
  const moments = Array.from({ length: 201 }, (_, i) => i / 200);

  it('starts and ends with the passenger who pays', () => {
    expect(stepOf(fareAt(0))).toBe(0);
    expect(stepOf(fareAt(1))).toBe(0);
  });

  it('brings no change before the coin is in the tray', () => {
    const tooEarly = moments.map(fareAt).filter(({ go, back }) => back > 0 && go < 6);

    expect(tooEarly).toEqual([]);
  });

  it('never turns round while the visitor scrolls on', () => {
    const all = moments.map(fareAt);
    const turned = all.slice(1).filter(({ go, back }, i) => go < all[i].go || back < all[i].back);

    expect(turned).toEqual([]);
  });

  it('has one label at a time on the way out, and all three on the way back', () => {
    const labels = (d1: number) =>
      labelStrengths({ x0: 1, x1: 0, ground: [1, 0], d1, ...fareAt(d1) });

    expect(labels(0)).toEqual([1, 0, 0]);
    expect(labels(0.3)).toEqual([0, 1, 0]);
    expect(labels(0.5)).toEqual([0, 0, 1]);
    expect(labels(1)).toEqual([1, 1, 1]);
  });

  it('takes the labels away with the page when a swipe leaves the section before the picture', () => {
    const labels = (x0: number, x1: number, ground: readonly number[]) =>
      labelStrengths({ x0, x1, ground, d1: 1, ...fareAt(1) });

    expect(labels(1, 0, [1, 1])).toEqual([0, 0, 0]); // On to Tools.
    expect(labels(1, 0, [0, 0])).toEqual([0, 0, 0]); // Back to the first screen.
    expect(labels(0.5, 0, [1, 0])).toEqual([0, 0, 0]); // Not there yet.
  });
});
