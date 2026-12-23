import type { Journey } from '../shared/journey';
import type { Engine } from './engine';
import { followPage } from './follow-page';
import { layout } from './layout';
import type { Page } from './page';

describe('followPage', () => {
  /** The sizes of the page, which a test can change. In pixels. */
  let size: { width: number; height: number; section: number; copy: number };
  let page: Page;
  let engine: { measure: () => void; draw: () => void; wake: () => void };
  let journey: { note: () => void; bring: () => void };
  /** What the engine and the journey were asked to do, in this order. */
  let done: string[];
  let listening: AbortController;
  /** Tells the page that something in it may have another size. */
  let resized: () => void;

  beforeEach(() => {
    size = { width: 1200, height: 800, section: 2000, copy: 300 };
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe = () => resized();
        disconnect = () => undefined;
      },
    );
    page = {
      root: {
        classList: document.documentElement.classList,
        get clientWidth() {
          return size.width;
        },
      },
      backdrop: {
        get offsetHeight() {
          return size.height;
        },
      },
      sections: [0, 1].map((i) => ({
        get offsetTop() {
          return i * size.section;
        },
        get offsetHeight() {
          return size.section;
        },
      })),
      copies: [
        {
          offsetWidth: 400,
          get offsetHeight() {
            return size.copy;
          },
        },
      ],
    } as unknown as Page;

    done = [];
    engine = {
      measure: () => {
        done.push('measure');
        Object.assign(layout, { width: size.width, tallHeight: size.height });
      },
      draw: () => done.push('draw'),
      wake: () => done.push('wake'),
    };
    journey = { note: () => done.push('note'), bring: () => done.push('bring') };

    document.documentElement.className = 'ready';
    Object.assign(layout, {
      width: size.width,
      tallHeight: size.height,
      sections: [0, 1].map((i) => ({ top: i * size.section, hold: 0 })),
    });
    listening = new AbortController();
    followPage(page, engine as unknown as Engine, journey as unknown as Journey, listening.signal);
  });

  afterEach(() => listening.abort());

  it('draws while somebody scrolls, and remembers the place', () => {
    dispatchEvent(new Event('scroll'));

    expect(done).toEqual(['note', 'wake']);
  });

  it('leaves the place to the plain page while that one shows', () => {
    document.documentElement.className = 'flat';

    dispatchEvent(new Event('scroll'));

    expect(done).toEqual(['wake']);
  });

  it('fits everything to a window of another size, and brings the visitor back to the place', () => {
    size.width = 900;

    dispatchEvent(new Event('resize'));

    expect(done).toEqual(['measure', 'bring', 'wake']);
  });

  it('takes no notice when only the address bar of a phone comes or goes', () => {
    vi.stubGlobal('innerHeight', 740);

    dispatchEvent(new Event('resize'));

    expect(done).toEqual([]);
  });

  it('does not measure the page again as long as it has the size that it had', () => {
    resized();
    expect(done).toEqual([]);

    size.width = 900;
    size.section = 2400;
    dispatchEvent(new Event('resize'));
    done = [];
    resized();
    expect(done).toEqual([]);
  });

  it('makes room for larger letters, and draws at once, because measuring empties the canvas', () => {
    size.copy = 380;

    resized();

    expect(done).toEqual(['measure', 'draw']);
  });

  it('measures the plain page again when its sections grow with the letters', () => {
    document.documentElement.className = 'flat';
    size.section = 2400;

    resized();

    expect(done).toEqual(['measure']);
  });

  it('is over when the ride ends', () => {
    listening.abort();

    dispatchEvent(new Event('scroll'));
    dispatchEvent(new Event('resize'));

    expect(done).toEqual([]);
  });
});
