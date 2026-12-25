import { largestFit } from './largest-fit';

describe('largestFit', () => {
  /** The scale for 1.33 metres of picture and cards of this height, one above the other. */
  const beside = (cards: number) => (590 - cards) / 1.33;

  it('takes the largest scale if there is room for it', () => {
    expect(largestFit(316, 200, () => beside(150))).toBe(316);
  });

  it('goes on for as long as the cards get higher, because their text needs another line', () => {
    const linesAt = (scale: number) => [280, 262, 245].filter((enough) => scale < enough).length;
    const fittingWith = (scale: number) => beside(225 + 20 * linesAt(scale));

    const scale = largestFit(316, 200, fittingWith);

    expect(linesAt(scale)).toBe(3);
    expect(fittingWith(scale)).toBe(scale);
  });

  it('does not try on cards that are narrower than the least', () => {
    const tried: number[] = [];

    const scale = largestFit(316, 200, (one) => {
      tried.push(one);
      return beside(400);
    });

    expect(scale).toBe(beside(400));
    expect(Math.min(...tried)).toBe(200);
  });
});
