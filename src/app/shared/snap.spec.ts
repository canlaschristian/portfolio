import { Page, needsStretching, wheelMove } from './snap';

describe('needsStretching', () => {
  it('leaves a section that fits the screen alone', () => {
    expect(needsStretching(900, 900)).toBe(false);
    expect(needsStretching(640, 900)).toBe(false);
  });

  it('tolerates a one-pixel rounding overflow', () => {
    expect(needsStretching(901, 900)).toBe(false);
  });

  it('stretches a section that overflows the screen only slightly', () => {
    expect(needsStretching(950, 900)).toBe(true);
  });

  it('still stretches one just below the clearly-taller mark', () => {
    expect(needsStretching(1049, 900)).toBe(true);
  });

  it('leaves a clearly taller section alone: it is scrolled through as it is', () => {
    expect(needsStretching(1050, 900)).toBe(false);
    expect(needsStretching(1600, 900)).toBe(false);
  });
});

describe('wheelMove', () => {
  // A screen 900px high. Hero and About fit it, Work is 1500px tall (it scrolls from 1800
  // to 2400), Stack fits, and Contact shares the last screen with a 120px footer.
  const page: Page = {
    viewportHeight: 900,
    sections: [
      { top: 0, height: 900 },
      { top: 900, height: 900 },
      { top: 1800, height: 1500 },
      { top: 3300, height: 900 },
      { top: 4200, height: 780 },
    ],
    end: 4200,
  };
  const move = (from: number, delta: number) => wheelMove(page, from, delta);

  describe('from a section that fits the screen', () => {
    it('goes down to the start of the next section', () => {
      expect(move(0, 100)).toEqual({ to: 900, rests: true });
    });

    it('goes up to the start of the previous one', () => {
      expect(move(900, -100)).toEqual({ to: 0, rests: true });
    });

    it('goes just as far however strong the notch is', () => {
      expect(move(0, 267)).toEqual({ to: 900, rests: true });
    });

    it('has nowhere to go above the top of the page', () => {
      expect(move(0, -100)).toBeNull();
    });

    it('has nowhere to go below the end of the page', () => {
      expect(move(4200, 100)).toBeNull();
    });

    it('takes a position a pixel off for that start', () => {
      expect(move(900.6, 100)).toEqual({ to: 1800, rests: true });
      expect(move(899.4, -100)).toEqual({ to: 0, rests: true });
    });

    it('counts a section a pixel or two taller than the screen as one that fits', () => {
      const uneven: Page = {
        viewportHeight: 900,
        sections: [
          { top: 0, height: 902 },
          { top: 902, height: 900 },
        ],
        end: 902,
      };

      expect(wheelMove(uneven, 0, 100)).toEqual({ to: 902, rests: true });
    });

    it('moves on to the nearest start when the page was left between two', () => {
      expect(move(400, 100)).toEqual({ to: 900, rests: true });
      expect(move(400, -100)).toEqual({ to: 0, rests: true });
    });
  });

  describe('in a section taller than the screen', () => {
    it('scrolls down by the notch', () => {
      expect(move(1800, 100)).toEqual({ to: 1900, rests: false });
    });

    it('scrolls back up by the notch', () => {
      expect(move(2200, -100)).toEqual({ to: 2100, rests: false });
    });

    it('stops where the end of the section reaches the bottom of the screen', () => {
      expect(move(2350, 100)).toEqual({ to: 2400, rests: true });
    });

    it('goes straight to that end rather than leave a sliver for another notch', () => {
      // A full notch would stop at 2360, 40px short of the end.
      expect(move(2260, 100)).toEqual({ to: 2400, rests: true });
    });

    it('stops at the start of the section on the way up', () => {
      expect(move(1850, -100)).toEqual({ to: 1800, rests: true });
    });

    it('moves on to the next section from its end', () => {
      expect(move(2400, 100)).toEqual({ to: 3300, rests: true });
    });

    it('moves back to the previous section from its start', () => {
      expect(move(1800, -100)).toEqual({ to: 900, rests: true });
    });

    it('is entered from below at its end', () => {
      expect(move(3300, -100)).toEqual({ to: 2400, rests: true });
    });
  });

  describe('at the end of the page', () => {
    it('ends on the last screen, which Contact shares with the footer', () => {
      expect(move(3300, 100)).toEqual({ to: 4200, rests: true });
    });

    it('shows the rest of the footer when that screen is too short for both', () => {
      const short = { ...page, end: 4260 };

      expect(wheelMove(short, 4200, 100)).toEqual({ to: 4260, rests: true });
      expect(wheelMove(short, 4260, -100)).toEqual({ to: 4200, rests: true });
    });
  });
});
