import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useMedia } from '../../testing/fake-media';
import { App } from '../app';
import { WIDE } from '../shared/media';
import { layout, positionOf, scrolledPast, through } from './layout';
import { Page, findPage } from './page';
import { STOPS } from './route';
import { showText } from './text';
import type { Frame } from './types';

describe('showText', () => {
  let fixture: ComponentFixture<App>;
  let page: Page;

  /** The ride is at a place: a section, how far through it, how far into the change to the next. */
  function show(section: number, held = 0, change = 0): void {
    layout.scroll = positionOf(section, held, change);
    const [d1, d3, d4] = [through(1), through(3), through(4)];
    const travelled = STOPS[0].at + d3 * (STOPS[4].at - STOPS[0].at);
    showText(page, { d1, d3, d4, x3: scrolledPast(3), travelled } as Frame);
  }

  const on = (elements: readonly HTMLElement[]) =>
    elements.flatMap((element, i) => (element.classList.contains('on') ? [i] : []));
  const readable = () =>
    page.fronts.flatMap((front, i) => (front.classList.contains('gone') ? [] : [i]));

  beforeEach(async () => {
    useMedia(WIDE);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = findPage(document);
    const holds = [0, 2000, 400, 5000, 3000, 0];
    layout.sections = holds.map((hold, i) => ({
      top: holds.slice(0, i).reduce((sum, h) => sum + h + 800, 0),
      hold,
    }));
  });

  it('shows the text of one section at a time', () => {
    for (let section = 0; section < 6; section++) {
      show(section, 0.5);
      expect(readable()).toEqual([section]);
    }

    show(1, 1, 0.3);
    expect(readable()).toEqual([]);
  });

  it('marks the service that the fare has come to', () => {
    show(1, 0.06);
    expect(on(page.beats)).toEqual([0]);
    show(1, 0.5);
    expect(on(page.beats)).toEqual([1]);
    show(1, 1);
    expect(on(page.beats)).toEqual([2]);
  });

  it('shows the job of the nearest stop, and marks its year', () => {
    STOPS.forEach(({ scroll }, i) => {
      show(3, scroll);

      expect(on(page.jobs)).toEqual([i]);
      expect(page.years.map((year) => year.getAttribute('aria-current'))).toEqual(
        page.years.map((_, year) => (year === i ? 'step' : null)),
      );
    });
  });

  it('gives the opening card the whole screen of a phone, before the first job', () => {
    useMedia();

    show(3, 0);
    expect(on(page.jobs)).toEqual([]);
    expect(page.intro.classList.contains('on')).toBe(true);

    show(3, STOPS[0].scroll);
    expect(on(page.jobs)).toEqual([0]);
    expect(page.intro.classList.contains('on')).toBe(false);
  });

  it('shows the projects together on a wide screen, and one by one on a phone', () => {
    show(4, 0.9);
    expect(on(page.shots)).toEqual([0, 1, 2]);

    useMedia();
    show(4, 0.58);
    expect(on(page.shots)).toEqual([1]);
  });

  it('lets a card lead on from its window as well, once the rain cover there is up', () => {
    const open = () => page.shots.map((card) => card.classList.contains('open'));

    for (const media of [WIDE, '']) {
      useMedia(...(media ? [media] : []));
      show(4, 0.05);
      expect(open()).toEqual([false, false, false]);
      show(4, 0.32);
      expect(open()).toEqual([true, false, false]);
      show(4, 0.92);
      expect(open()).toEqual([true, true, true]);
    }
  });

  it('shows the names of the tools only while their owners sit still', () => {
    show(2, 0.5);
    expect(page.seatLists.map((list) => Number(list.style.opacity))).toEqual([1, 1]);

    show(2, 1, 0.2);
    expect(page.seatLists.map((list) => Number(list.style.opacity))).toEqual([0, 0]);
  });
});
