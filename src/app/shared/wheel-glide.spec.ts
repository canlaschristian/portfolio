import { TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from './media';
import { WheelGlide } from './wheel-glide';

describe('WheelGlide', () => {
  /** Every scroll the page was asked for, in order. */
  let scrolls: ScrollToOptions[];
  let glide: WheelGlide;

  const at = () => window.scrollY;

  /** A section at `top` that is `height` tall, as layout would report it. */
  function section(top: number, height: number): HTMLElement {
    const element = document.createElement('section');
    Object.defineProperty(element, 'offsetTop', { value: top });
    Object.defineProperty(element, 'offsetHeight', { value: height });
    return element;
  }

  /**
   * A screen 900px high. Hero and About fit it, Work is 1500px tall (it scrolls from 1800
   * to 2400), Stack fits, and Contact shares the last screen with the footer.
   *
   * The browser is a slow one: a smooth scroll arrives half a second after it was asked
   * for, and the page stays where it was until then.
   */
  function create(options: { reducedMotion?: boolean; startAt?: number } = {}): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: options.reducedMotion ?? false }],
    });
    vi.stubGlobal('innerHeight', 900);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5100);
    scrolls = [];
    vi.stubGlobal('scrollY', options.startAt ?? 0);
    let arrival: ReturnType<typeof setTimeout>;
    vi.stubGlobal('scrollTo', (place: ScrollToOptions) => {
      scrolls.push(place);
      clearTimeout(arrival);
      arrival = setTimeout(
        () => vi.stubGlobal('scrollY', place.top),
        place.behavior === 'smooth' ? 500 : 0,
      );
    });

    glide = TestBed.inject(WheelGlide);
    glide.enable([
      section(0, 900),
      section(900, 900),
      section(1800, 1500),
      section(3300, 900),
      section(4200, 780),
    ]);
  }

  /** Turns the wheel by one event; a notch of a mouse wheel is 100px unless told otherwise. */
  function wheel(deltaY = 100, more: WheelEventInit = {}): WheelEvent {
    const event = new WheelEvent('wheel', { deltaY, cancelable: true, bubbles: true, ...more });
    window.dispatchEvent(event);
    return event;
  }

  const wait = (ms: number) => vi.advanceTimersByTime(ms);

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    glide.disable();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('one notch of a mouse wheel', () => {
    it('takes the page to the next section', () => {
      create();

      wheel();
      wait(600);

      expect(at()).toBe(900);
    });

    it('takes it back to the previous one', () => {
      create({ startAt: 900 });

      wheel(-100);
      wait(600);

      expect(at()).toBe(0);
    });

    it('replaces the scrolling the browser would have done', () => {
      create();

      expect(wheel().defaultPrevented).toBe(true);
    });

    it('has the browser glide there, in one smooth scroll', () => {
      create();

      wheel();

      expect(scrolls).toEqual([{ top: 900, behavior: 'smooth' }]);
    });

    it('counts the lines of a wheel that reports lines, as Firefox does', () => {
      create();

      wheel(3, { deltaMode: WheelEvent.DOM_DELTA_LINE });
      wait(600);

      expect(at()).toBe(900);
    });
  });

  describe('one roll of the wheel', () => {
    it('is worth one section, however many notches it has', () => {
      create();

      wheel();
      wait(60);
      wheel();
      wait(60);
      wheel();
      wait(600);

      expect(at()).toBe(900);
    });

    it('swallows those extra notches, so the browser does not scroll on', () => {
      create();
      wheel();
      wait(60);

      expect(wheel().defaultPrevented).toBe(true);
    });

    it('ends when the wheel is turned back the other way, which starts a roll of its own', () => {
      create({ startAt: 900 });

      wheel();
      wait(60);
      wheel(-100);
      wait(600);

      expect(at()).toBe(900);
    });

    it('is followed by the next section on the next roll, even before the page has arrived', () => {
      create();

      wheel();
      wait(250); // a pause: the first roll is over, the glide is not
      wheel();
      wait(600);

      expect(at()).toBe(1800);
    });

    it('starts from wherever the page is once the glide is over', () => {
      create();
      wheel();
      wait(600);

      vi.stubGlobal('scrollY', 3300); // a key or the scrollbar took the page elsewhere
      wait(600);
      wheel();
      wait(600);

      expect(at()).toBe(4200);
    });
  });

  describe('in a section taller than the screen', () => {
    it('scrolls by the notch', () => {
      create({ startAt: 1800 });

      wheel();
      wait(600);

      expect(at()).toBe(1900);
    });

    it('scrolls by every notch of a roll', () => {
      create({ startAt: 1800 });

      wheel();
      wait(60);
      wheel();
      wait(60);
      wheel();
      wait(600);

      expect(at()).toBe(2100);
    });

    it('stops at the end of the section, however long the roll', () => {
      create({ startAt: 1800 });

      for (let notch = 0; notch < 12; notch++) {
        wheel();
        wait(60);
      }
      wait(600);

      expect(at()).toBe(2400);
    });

    it('moves on to the next section with the roll after that', () => {
      create({ startAt: 2400 });

      wheel();
      wait(600);

      expect(at()).toBe(3300);
    });
  });

  describe('everything that is not a notch of a mouse wheel', () => {
    it('leaves a trackpad swipe, which starts softly, to the browser', () => {
      create();

      const swipe = [wheel(4), wheel(22), wheel(80), wheel(120)];

      expect(swipe.map((event) => event.defaultPrevented)).toEqual([false, false, false, false]);
      expect(scrolls).toEqual([]);
    });

    it('answers the wheel again once that swipe is over', () => {
      create();
      wheel(4);
      wait(400);

      wheel();
      wait(600);

      expect(at()).toBe(900);
    });

    it('leaves zooming with Ctrl and the wheel alone', () => {
      create();

      expect(wheel(100, { ctrlKey: true }).defaultPrevented).toBe(false);
      expect(scrolls).toEqual([]);
    });

    it('leaves sideways scrolling alone', () => {
      create();

      expect(wheel(0, { deltaX: 100 }).defaultPrevented).toBe(false);
    });

    it('leaves the wheel alone while Shift is held, which scrolls sideways too', () => {
      create();

      expect(wheel(100, { shiftKey: true }).defaultPrevented).toBe(false);
      expect(scrolls).toEqual([]);
    });

    it('leaves a wheel event that cannot be cancelled alone', () => {
      create();

      wheel(100, { cancelable: false });

      expect(scrolls).toEqual([]);
    });
  });

  describe('at the end of the page', () => {
    it('has nothing to do, and leaves the turn to the browser', () => {
      create({ startAt: 4200 });

      expect(wheel().defaultPrevented).toBe(false);
      expect(scrolls).toEqual([]);
    });

    it('swallows a turn while the page is still gliding there', () => {
      create({ startAt: 3300 });
      wheel();
      wait(250);

      expect(wheel().defaultPrevented).toBe(true);
      expect(scrolls).toHaveLength(1);
    });
  });

  it('jumps instead of gliding for visitors who prefer reduced motion', () => {
    create({ reducedMotion: true });

    wheel();

    expect(scrolls).toEqual([{ top: 900, behavior: 'instant' }]);
  });

  it('leaves the wheel to the browser once it is disabled', () => {
    create();
    glide.disable();

    expect(wheel().defaultPrevented).toBe(false);
  });
});
