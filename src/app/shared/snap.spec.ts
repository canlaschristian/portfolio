import { fitsStrictSnap } from './snap';

describe('fitsStrictSnap', () => {
  it('allows snapping when every section fits the screen', () => {
    expect(fitsStrictSnap([900, 899, 640], 900)).toBe(true);
  });

  it('tolerates a one-pixel rounding overflow', () => {
    expect(fitsStrictSnap([901], 900)).toBe(true);
  });

  it('allows a section clearly taller than the screen, which scrolls inside itself', () => {
    expect(fitsStrictSnap([900, 1050], 900)).toBe(true);
  });

  it('refuses when a section overflows the screen only slightly', () => {
    expect(fitsStrictSnap([900, 950], 900)).toBe(false);
  });

  it('refuses just below the clearly-taller threshold', () => {
    expect(fitsStrictSnap([1049], 900)).toBe(false);
  });
});
