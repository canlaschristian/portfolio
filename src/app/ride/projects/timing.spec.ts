import { COVERS_DOWN, howFarOpen } from './timing';

describe('howFarOpen', () => {
  const covers = [0, 1, 2];
  const shapes = [true, false];

  it('keeps the covers rolled up during the ride', () => {
    for (const i of covers) {
      expect(howFarOpen(i, { x3: 0, d4: 0 }, true)).toBe(1);
    }
  });

  it('hangs every cover in its window before a screen appears behind it', () => {
    for (const isWide of shapes) {
      for (const i of covers) {
        expect(howFarOpen(i, { x3: COVERS_DOWN, d4: 0 }, isWide)).toBeLessThan(0.01);
      }
    }
  });

  it('opens one window after another, and the last one before the page moves on', () => {
    const manyShares = Array.from({ length: 101 }, (_, i) => i / 100);
    for (const isWide of shapes) {
      const [first, second, third] = covers.map(
        (i) => manyShares.find((d4) => howFarOpen(i, { x3: 1, d4 }, isWide) > 0.99) ?? Infinity,
      );
      expect(first).toBeLessThan(second);
      expect(second).toBeLessThan(third);
      expect(third).toBeLessThan(0.95);
    }
  });
});
