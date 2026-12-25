import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useMedia } from '../../../testing/fake-media';
import { App } from '../../app';
import { WIDE } from '../../shared/media';
import { layout } from '../layout';
import { Page, findPage } from '../page';
import { fitProjects } from './fit';

describe('fitProjects', () => {
  let fixture: ComponentFixture<App>;
  let page: Page;

  /** Fits the projects into a window: how wide the pictures are then, and what is free below. */
  function fitInto(width: number, height: number) {
    Object.assign(layout, { width, height });
    fitProjects(page);
    const [card] = page.shots;
    return {
      picture: parseFloat(card.style.width),
      below: height - parseFloat(page.shotList.style.top) - card.offsetHeight,
      hasHeading: !page.copies[4].classList.contains('tight'),
    };
  }

  beforeEach(async () => {
    useMedia(WIDE);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = findPage(document);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains('copy')) {
        return this.classList.contains('tight') ? 84 : 145;
      }
      // A card: the narrower it is, the more lines its text needs.
      return 100 + 22 * Math.ceil(720 / (parseFloat(this.style.width) - 32));
    });
  });

  afterEach(() => fixture.destroy());

  it('keeps the cards inside the window', () => {
    for (const [width, height] of [
      [1024, 768],
      [1093, 530],
      [1366, 641],
      [1920, 560],
    ]) {
      expect(fitInto(width, height).below).toBeGreaterThan(21.9);
    }
  });

  it('lets the heading give way in a low window, so that the pictures stay large', () => {
    const high = fitInto(1366, 1000);
    const low = fitInto(1366, 540);
    const highAgain = fitInto(1366, 1000);

    expect(high.hasHeading).toBe(true);
    expect(low.hasHeading).toBe(false);
    expect(low.picture).toBeGreaterThan(0.75 * high.picture);
    expect(highAgain).toEqual(high);
  });
});
