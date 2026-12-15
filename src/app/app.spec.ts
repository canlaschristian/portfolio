import { ComponentFixture, TestBed } from '@angular/core/testing';
import { removeFakeFonts, useFakeFonts } from '../testing/fake-fonts';
import { App } from './app';
import { Toast } from './shared/toast';

const DESKTOP = '(min-width: 981px) and (hover: hover) and (pointer: fine)';

/** Listeners the page has put on media queries, by query. */
let mediaListeners: Map<string, () => void>;
/** The queries that currently match; change it and call `mediaChanged()` to simulate a change. */
let matchingMedia: string[];

/** Makes `matchMedia` report a match for exactly the given queries. */
function stubMatchMedia(...matching: string[]): void {
  matchingMedia = matching;
  mediaListeners = new Map();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matchingMedia.includes(query);
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => mediaListeners.set(query, listener),
    removeEventListener: () => mediaListeners.delete(query),
  }));
}

/** Tells the page that the given query started or stopped matching. */
function mediaChanged(query: string): void {
  mediaListeners.get(query)?.();
}

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let el: HTMLElement;

  async function create(): Promise<void> {
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    el = fixture.nativeElement;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    removeFakeFonts();
    document.documentElement.classList.remove('snap-strict');
  });

  it('lays the page out as hero, about, services, work, experience, stack, contact', async () => {
    await create();

    const sections = [...el.querySelectorAll('main section')].map((section) => section.id);

    expect(sections).toEqual([
      'top',
      'about',
      'services',
      'work',
      'experience',
      'stack',
      'contact',
    ]);
  });

  it('frames the sections with the navigation above and the footer below', async () => {
    await create();

    expect(el.querySelector('header nav')).not.toBeNull();
    expect(el.querySelector('main ~ app-footer footer')).not.toBeNull();
  });

  it('carries the shapes of the drawn icons, for every section to use', async () => {
    await create();

    expect(el.querySelector('symbol#i-arrow')).not.toBeNull();
  });

  it('shows a message when one is raised, and announces it politely', async () => {
    await create();
    const toast = el.querySelector<HTMLElement>('.toast')!;

    TestBed.inject(Toast).show('Email address copied');
    await fixture.whenStable();

    expect(toast.classList.contains('show')).toBe(true);
    expect(toast.textContent?.trim()).toBe('Email address copied');
    expect(toast.getAttribute('aria-live')).toBe('polite');
  });

  it('keeps the message off screen until one is raised', async () => {
    await create();

    expect(el.querySelector('.toast')?.classList.contains('show')).toBe(false);
  });

  describe('scrolling', () => {
    const snapping = () => document.documentElement.classList.contains('snap-strict');
    /** Ids of the sections that were stretched to be scrolled through. */
    const stretched = () => [...el.querySelectorAll('section.snap-tall')].map((s) => s.id);

    /** Gives the window a height, and every section the same height. */
    function lay(out: { screen: number; sections: number }) {
      vi.stubGlobal('innerHeight', out.screen);
      return vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(out.sections);
    }

    it('glides from section to section on a desktop with a mouse or trackpad', async () => {
      stubMatchMedia(DESKTOP);

      await create();

      expect(snapping()).toBe(true);
    });

    it('scrolls freely on touch screens and small windows', async () => {
      stubMatchMedia();
      lay({ screen: 800, sections: 850 });

      await create();

      expect(snapping()).toBe(false);
      expect(stretched()).toEqual([]);
    });

    it('leaves sections that fit the screen as they are', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 800 });

      await create();

      expect(stretched()).toEqual([]);
    });

    it('keeps gliding when a section is slightly too tall, and stretches it to be scrolled through', async () => {
      stubMatchMedia(DESKTOP);
      // Too tall to fit, too short to scroll inside comfortably.
      lay({ screen: 800, sections: 850 });

      await create();

      expect(snapping()).toBe(true);
      expect(stretched()).toEqual(['top', 'about', 'services', 'work', 'experience', 'stack']);
    });

    it('never stretches Contact, which shares the last screen with the footer', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 850 });

      await create();

      expect(stretched()).not.toContain('contact');
    });

    it('leaves a section that is clearly taller than the screen as it is', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 1400 });

      await create();

      expect(snapping()).toBe(true);
      expect(stretched()).toEqual([]);
    });

    it('measures a stretched section by its own height the next time, not by the stretch', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 850 });
      await create();

      window.dispatchEvent(new Event('resize'));

      expect(stretched()).toHaveLength(6);
    });

    it('lets go of the stretch once the window is resized so that the section fits', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 850 });
      await create();

      vi.stubGlobal('innerHeight', 900);
      window.dispatchEvent(new Event('resize'));

      expect(stretched()).toEqual([]);
    });

    it('measures again once the web fonts have loaded', async () => {
      const fontsLoaded = useFakeFonts();
      stubMatchMedia(DESKTOP);
      const height = lay({ screen: 800, sections: 850 });
      await create();

      height.mockReturnValue(800);
      await fontsLoaded();

      expect(stretched()).toEqual([]);
    });

    it('stops gliding when the mouse is swapped for a touch screen', async () => {
      stubMatchMedia(DESKTOP);
      lay({ screen: 800, sections: 850 });
      await create();

      matchingMedia = [];
      mediaChanged(DESKTOP);

      expect(snapping()).toBe(false);
      expect(stretched()).toEqual([]);
    });

    describe('with a mouse wheel', () => {
      const SECTIONS = ['top', 'about', 'services', 'work', 'experience', 'stack', 'contact'];

      /** Turns the wheel by a notch, and tells whether the page took that turn from the browser. */
      function wheelTaken(): boolean {
        const notch = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
        window.dispatchEvent(notch);
        return notch.defaultPrevented;
      }

      beforeEach(() => {
        // Seven sections, one below the other, each as tall as the 800px screen.
        lay({ screen: 800, sections: 800 });
        vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
          this: HTMLElement,
        ) {
          return SECTIONS.indexOf(this.id) * 800;
        });
        vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(7 * 800);
        vi.stubGlobal('scrollTo', () => undefined);
      });

      it('answers a notch of the wheel itself on a desktop, to glide to the next section', async () => {
        stubMatchMedia(DESKTOP);

        await create();

        expect(wheelTaken()).toBe(true);
      });

      it('leaves the wheel to the browser on touch screens and small windows', async () => {
        stubMatchMedia();

        await create();

        expect(wheelTaken()).toBe(false);
      });

      it('hands the wheel back when the mouse is swapped for a touch screen', async () => {
        stubMatchMedia(DESKTOP);
        await create();

        matchingMedia = [];
        mediaChanged(DESKTOP);

        expect(wheelTaken()).toBe(false);
      });

      it('hands the wheel back when the page is taken down', async () => {
        stubMatchMedia(DESKTOP);
        await create();

        fixture.destroy();

        expect(wheelTaken()).toBe(false);
      });
    });
  });
});
