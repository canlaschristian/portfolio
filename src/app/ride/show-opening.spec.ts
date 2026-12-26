import { TestBed } from '@angular/core/testing';
import { TOUCH, WIDE } from '../shared/media';
import { useMedia } from '../../testing/fake-media';
import { App } from '../app';
import { cameras } from './cameras';
import { Drives } from './drives';
import { layout } from './layout';
import { STOP, openingAt } from './opening';
import { type Page, findPage } from './page';
import { attendOpening, showOpening } from './show-opening';

describe('showOpening', () => {
  const root = document.documentElement;
  let page: Page;

  const show = (ms: number) => showOpening(page, openingAt(ms, cameras.wide[0]));
  const number = (element: HTMLElement, property: string) =>
    parseFloat(element.style.getPropertyValue(property));

  beforeEach(async () => {
    useMedia(WIDE);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = findPage(document);
    root.className = 'loading ready';
    Object.assign(layout, { width: 1425, height: 900, tallHeight: 900 });
    layout.drawing = { x: 831.7, ground: 377.4, scale: 76.5 };
  });

  afterEach(() => {
    root.className = '';
    layout.drawing = null;
  });

  it('begins with the loading screen as it is', () => {
    show(0);

    expect(root.classList).toContain('opening');
    expect(number(page.drawing, '--light')).toBeLessThan(0); // All of the drawing is there.
    expect(number(page.road, '--sunk')).toBe(0);
    expect(number(page.road, '--long')).toBe(1);
    expect(number(page.road, '--thick')).toBe(1);
    expect(number(page.message, '--fall')).toBe(0);
    expect(number(page.menu, '--shown')).toBe(0);
  });

  it('hides the giant word behind the road until it rises', () => {
    show(0);
    const top = 58 + number(page.words.hero, '--down');

    expect(top).toBeGreaterThan(layout.drawing!.ground);
  });

  it('takes the drawing away from the left to the right', () => {
    show(75);
    const early = number(page.drawing, '--light');
    show(225);
    const late = number(page.drawing, '--light');

    expect(early).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(early);
    show(330);
    expect(number(page.drawing, '--light')).toBeGreaterThan(620); // It is that long.
  });

  it('draws a curtain over it, and holds the drawing still behind that', () => {
    show(150);

    expect(number(page.curtain, '--light')).toBe(number(page.drawing, '--light'));
  });

  it('stretches the road line up to both edges of the window', () => {
    show(400);
    const { width, drawing } = layout;

    expect(number(page.road, '--long') * 9.32 * drawing!.scale).toBeGreaterThan(width);
  });

  it('keeps the text as far below the name as it is in the end', () => {
    for (const ms of [300, 600, 800]) {
      show(ms);

      expect(number(page.words.hero, '--down')).toBeGreaterThan(0);
      expect(number(page.copies[0], '--down')).toBe(number(page.words.hero, '--down'));
    }
  });

  it('lets the links in the menu be pressed as soon as they can be seen', () => {
    show(300);
    expect(page.menu.style.pointerEvents).toBe('none');

    show(900);
    expect(page.menu.style.pointerEvents).toBe('');
  });

  it('leaves the menu to the Tab key all the time, because a key makes it appear', () => {
    page.menu.inert = false;

    show(0);

    expect(page.menu.inert).toBe(false);
  });

  it('leaves nothing behind when it is over', () => {
    show(300);
    root.classList.remove('loading');

    show(STOP);

    expect(root.className).toBe('ready');
    expect(page.loadingScreen.hidden).toBe(true);
    expect(page.menu.style.pointerEvents).toBe('');
  });

  it('leaves the loading screen where it is when the page has to stay closed after all', () => {
    show(0);

    showOpening(page, null);

    expect(root.className).toBe('loading ready');
    expect(page.loadingScreen.hidden).toBe(false);
  });

  it('does not touch the page when there was no opening', () => {
    showOpening(page, null);

    expect(page.loadingScreen.hidden).toBe(false); // It leaves in its own way.
  });
});

describe('attendOpening', () => {
  const root = document.documentElement;
  let page: Page;
  let drives: Drives;
  let listening: AbortController;

  /** How far the opening gets in one frame, in milliseconds. */
  const frame = () => {
    const before = drives.opening!;
    drives.step(0, 16);
    return drives.opening! - before;
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    page = findPage(document);
    root.className = 'ready opening';
    drives = new Drives();
    drives.open();
    listening = new AbortController();
    attendOpening(page, drives, listening.signal);
  });

  afterEach(() => {
    listening.abort();
    vi.useRealTimers();
    root.className = '';
  });

  it.each(['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'])(
    'hurries when somebody wants to go on: %s',
    (type) => {
      const slow = frame();

      dispatchEvent(new Event(type));

      expect(frame()).toBeGreaterThan(4 * slow);
    },
  );

  it('is over at once when the first screen is out of sight, for example after the End key', () => {
    layout.height = 900;
    vi.stubGlobal('scrollY', 1000);

    dispatchEvent(new Event('scroll'));

    expect(drives.opening).toBeNull();
    expect(root.className).toBe('ready');
  });

  it('goes on after a swipe on a phone, where the picture is still at the first screen', () => {
    useMedia(TOUCH);
    layout.height = 750;
    layout.scroll = 40;
    vi.stubGlobal('scrollY', 800);

    dispatchEvent(new Event('scroll'));
    expect(drives.opening).not.toBeNull();

    // A link has cut to that place.
    layout.scroll = 800;
    dispatchEvent(new Event('scroll'));
    expect(drives.opening).toBeNull();
  });

  it('takes its time as long as somebody only watches', () => {
    dispatchEvent(new Event('pointermove'));

    expect(frame()).toBe(16);
  });

  it('gives the page back in any case, even if nothing is drawn any more', () => {
    vi.advanceTimersByTime(2500);

    expect(drives.opening).toBeNull();
    expect(root.className).toBe('ready');
    expect(page.loadingScreen.hidden).toBe(true);
  });

  it('does not take the last stop for an opening', () => {
    drives.stop();
    drives.halt();

    vi.advanceTimersByTime(4000);

    expect(drives.left).toBeGreaterThan(0);
  });

  it('ends with the ride', () => {
    listening.abort();

    expect(root.className).toBe('ready');
  });
});
