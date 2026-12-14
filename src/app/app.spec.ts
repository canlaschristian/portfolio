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

  it('lays the page out as hero, services, work, experience, stack, contact', async () => {
    await create();

    const sections = [...el.querySelectorAll('main section')].map((section) => section.id);

    expect(sections).toEqual(['top', 'services', 'work', 'experience', 'stack', 'contact']);
  });

  it('frames the sections with the navigation above and the footer below', async () => {
    await create();

    expect(el.querySelector('header nav')).not.toBeNull();
    expect(el.querySelector('main ~ app-footer footer')).not.toBeNull();
  });

  it('shows a message when one is raised, and announces it politely', async () => {
    await create();
    const toast = el.querySelector<HTMLElement>('.toast')!;

    TestBed.inject(Toast).show('Copied to clipboard ✓');
    await fixture.whenStable();

    expect(toast.classList.contains('show')).toBe(true);
    expect(toast.textContent?.trim()).toBe('Copied to clipboard ✓');
    expect(toast.getAttribute('aria-live')).toBe('polite');
  });

  it('keeps the message off screen until one is raised', async () => {
    await create();

    expect(el.querySelector('.toast')?.classList.contains('show')).toBe(false);
  });

  it('snaps section by section on a desktop where every section fits the screen', async () => {
    // jsdom reports every section as 0px tall, so they all fit.
    stubMatchMedia(DESKTOP);

    await create();

    expect(document.documentElement.classList.contains('snap-strict')).toBe(true);
  });

  it('scrolls freely on touch screens and small windows', async () => {
    stubMatchMedia();

    await create();

    expect(document.documentElement.classList.contains('snap-strict')).toBe(false);
  });

  it('scrolls freely when a section is slightly too tall for the screen', async () => {
    stubMatchMedia(DESKTOP);
    vi.stubGlobal('innerHeight', 800);
    // Every section reports 850px: too tall to fit, too short to scroll inside.
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(850);

    await create();

    expect(document.documentElement.classList.contains('snap-strict')).toBe(false);
  });

  it('starts snapping once the window is resized so that every section fits', async () => {
    stubMatchMedia(DESKTOP);
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(850);
    await create();

    vi.stubGlobal('innerHeight', 900);
    window.dispatchEvent(new Event('resize'));

    expect(document.documentElement.classList.contains('snap-strict')).toBe(true);
  });

  it('starts snapping once the web fonts have loaded and every section fits', async () => {
    const fontsLoaded = useFakeFonts();
    stubMatchMedia(DESKTOP);
    vi.stubGlobal('innerHeight', 800);
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(850);
    await create();

    height.mockReturnValue(800);
    await fontsLoaded();

    expect(document.documentElement.classList.contains('snap-strict')).toBe(true);
  });

  it('stops snapping when the mouse is swapped for a touch screen', async () => {
    stubMatchMedia(DESKTOP);
    await create();

    matchingMedia = [];
    mediaChanged(DESKTOP);

    expect(document.documentElement.classList.contains('snap-strict')).toBe(false);
  });
});
