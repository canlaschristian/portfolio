import { useMedia } from '../../testing/fake-media';
import { CALM, TOUCH, WIDE } from '../shared/media';
import { keepUp, scrollPage } from './keep-up';
import { cutTo, layout, positionOf } from './layout';

describe('keepUp', () => {
  /** Lets the picture follow the page for so many seconds. */
  function follow(seconds: number): void {
    for (let frame = 0; frame < seconds * 60; frame++) {
      keepUp(1 / 60);
    }
  }

  const [from, to] = [0.285, 0.5]; // From the second job to the third.

  beforeEach(() => {
    const holds = [0, 900, 375, 3150, 1575, 0];
    layout.height = 750;
    layout.sections = holds.map((hold, i) => ({
      top: holds.slice(0, i).reduce((sum, h) => sum + h + 750, 0),
      hold,
    }));
    cutTo(positionOf(3, from));
    vi.stubGlobal('scrollY', positionOf(3, to));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('follows the wheel of a mouse at once, but softly', () => {
    useMedia(WIDE);

    follow(0.05);
    expect(layout.scroll).toBeLessThan(scrollY - 100);

    follow(1);
    expect(layout.scroll).toBe(scrollY);
  });

  it('takes its time after a swipe on a phone', () => {
    useMedia(TOUCH);

    follow(0.5);
    expect(layout.page).toBe(scrollY);
    expect(layout.scroll).toBeLessThan(positionOf(3, (from + to) / 2));

    follow(2.5);
    expect(layout.scroll).toBe(scrollY);
  });

  it('is there at once for somebody who asked for less motion', () => {
    useMedia(TOUCH, CALM);

    keepUp(1 / 60);

    expect([layout.page, layout.scroll]).toEqual([scrollY, scrollY]);
  });

  it('cuts to a place that is far away: nobody has scrolled there', () => {
    for (const media of [WIDE, TOUCH]) {
      useMedia(media);
      cutTo(positionOf(3, from));
      vi.stubGlobal('scrollY', positionOf(5));

      keepUp(1 / 60);

      expect(layout.scroll).toBe(scrollY);
    }
  });

  it('is there at once when somebody follows a link on a phone, unless that is to show the way', () => {
    useMedia(TOUCH);
    const [, third, fourth] = [from, to, 0.715].map((halt) => positionOf(3, halt));
    vi.stubGlobal('scrollTo', ({ top }: ScrollToOptions) => vi.stubGlobal('scrollY', top));

    scrollPage(third, false);
    expect(layout.scroll).toBe(third);

    scrollPage(fourth, true);
    keepUp(1 / 60);
    expect(layout.page).toBe(fourth);
    expect(layout.scroll).toBeLessThan(fourth);
  });

  it('never cuts on a phone just because several swipes have left the picture behind', () => {
    useMedia(TOUCH);
    for (const place of [positionOf(3, 0.93), positionOf(4, 0.05), positionOf(4, 0.92)]) {
      vi.stubGlobal('scrollY', place);
      keepUp(1 / 60);
    }

    expect(scrollY - layout.scroll).toBeGreaterThan(2.5 * layout.height);
  });
});
