import { sharpness, type Sharpness } from './sharpness';

describe('sharpness', () => {
  /** Draws for a while, with so many milliseconds between two frames. Returns how sharp each one was. */
  function ride(picture: Sharpness, gap: number): number[] {
    return Array.from({ length: 400 }, () => {
      picture.watch(gap);
      return picture.ratio();
    });
  }

  beforeEach(() => vi.stubGlobal('devicePixelRatio', 3));
  afterEach(() => vi.unstubAllGlobals());

  it('gets coarser little by little while a device cannot keep up, but never too coarse', () => {
    const picture = sharpness();
    const before = picture.ratio();

    const steps = [...new Set([before, ...ride(picture, 45)])];

    expect(steps.length).toBeGreaterThan(2);
    expect(steps).toEqual([...steps].sort((a, b) => b - a));
    expect(picture.ratio()).toBeGreaterThan(1);
  });

  it('does not take a pause for a slow frame', () => {
    const picture = sharpness();
    const before = picture.ratio();

    // Somebody scrolls a little, reads for two seconds, and scrolls on.
    for (let i = 0; i < 20; i++) {
      picture.rested();
      picture.watch(2000);
      ride(picture, 16);
    }
    // In the middle of the ride they look at another tab, for two seconds or for a minute.
    for (const pause of [2000, 60_000, 2000]) {
      picture.watch(pause);
      ride(picture, 16);
    }

    expect(picture.ratio()).toBe(before);
  });

  it('is that of the screen that the window is on, which may change', () => {
    const picture = sharpness();
    vi.stubGlobal('devicePixelRatio', 1);
    expect(picture.ratio()).toBe(1);

    vi.stubGlobal('devicePixelRatio', 1.5);
    expect(picture.ratio()).toBe(1.5);
  });
});
