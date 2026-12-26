import { TestBed } from '@angular/core/testing';
import { App } from '../app';
import { layout } from './layout';
import { measurePage } from './measure';
import { type Page, findPage } from './page';

describe('measurePage', () => {
  /** The size of the window, which a test can change. In pixels. */
  let size: { width: number; height: number };
  let page: Page;

  const put = (element: Element, left: number, top: number, width: number, height: number) =>
    vi
      .spyOn(element, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(left, top, width, height));

  beforeEach(async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = findPage(document);
    size = { width: 1425, height: 900 };
    vi.spyOn(page.backdrop, 'offsetWidth', 'get').mockImplementation(() => size.width);
    vi.spyOn(page.backdrop, 'offsetHeight', 'get').mockImplementation(() => size.height);
    // As on a laptop.
    put(page.drawing, 602, 179, 474.3, 200);
    put(page.road, 0, 378, 1425, 6);
    put(page.copies[0], 942, 567, 432, 274);
    document.documentElement.className = 'loading';
  });

  afterEach(() => (layout.drawing = null));

  it('finds the drawn jeepney, whose place the live one takes', () => {
    measurePage(page);

    // The drawing is 6.2 metres long. The middle of the jeepney is 3 metres from its left edge.
    expect(layout.drawing!.scale).toBeCloseTo(76.5);
    expect(layout.drawing!.x).toBeCloseTo(602 + 3 * 76.5);
    expect(layout.drawing!.ground).toBe(378);
  });

  it('remembers it when the page has opened, because then the drawing is on the move', () => {
    measurePage(page);
    const { drawing } = layout;
    document.documentElement.className = 'opening';
    put(page.road, 0, 500, 1425, 6);
    put(page.copies[0], 942, 568, 432, 273); // The letters may have changed a little.

    measurePage(page);

    expect(layout.drawing).toBe(drawing);
  });

  it('forgets it when the window gets another size', () => {
    measurePage(page);
    document.documentElement.className = 'opening';
    size.width = 1300;

    measurePage(page);

    expect(layout.drawing).toBeNull();
  });

  it('finds none on a page that was open from the beginning', () => {
    document.documentElement.className = '';

    measurePage(page);

    expect(layout.drawing).toBeNull();
  });

  it('finds none when the text begins above the road, which could not hide it then', () => {
    put(page.copies[0], 942, 380, 432, 500); // Very large letters.

    measurePage(page);

    expect(layout.drawing).toBeNull();
  });
});
