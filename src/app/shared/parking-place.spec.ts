import { useMedia } from '../../testing/fake-media';
import { WIDE } from './media';
import { parkingPlace } from './parking-place';

describe('parkingPlace', () => {
  /**
   * The first section, as high as the window. `scrolled`: how far down the page the visitor is;
   * `hanging`: by how much the text, which stays in place for a while, hangs lower in the section.
   */
  function firstSection(
    [width, height]: readonly [number, number],
    copy: DOMRect,
    { scrolled = 0, hanging = 0 } = {},
  ): HTMLElement {
    document.body.innerHTML = `
      <section style="--cap: 250px"><div class="front"><div class="copy"></div></div></section>`;
    const section = document.querySelector('section')!;
    const front = section.querySelector<HTMLElement>('.front')!;
    const place = (element: Element, top: number, box = new DOMRect(0, 0, width, height)) =>
      vi
        .spyOn(element, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(box.x, box.y + top, box.width, box.height));

    vi.stubGlobal('innerHeight', height);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
    vi.spyOn(front, 'offsetHeight', 'get').mockReturnValue(height);
    place(section, -scrolled);
    place(front, hanging - scrolled);
    place(front.querySelector('.copy')!, hanging - scrolled, copy);
    return section;
  }

  const PHONE = [390, 844] as const;
  const textOnPhone = new DOMRect(20, 575, 350, 237);

  afterEach(() => (document.body.innerHTML = ''));

  it('is between the giant word and the text on a tall screen', () => {
    useMedia();

    const { scale, x, y } = parkingPlace(firstSection(PHONE, textOnPhone));

    // The jeepney is 2.85 metres high.
    expect(y - (2.85 / 2) * scale).toBeGreaterThan(58 + 0.8 * 250);
    expect(y + (2.85 / 2) * scale).toBeLessThan(textOnPhone.top);
    expect(x).toBe(390 / 2);
  });

  it('is the same one when somebody is further down the page', () => {
    useMedia();
    const fromTheTop = parkingPlace(firstSection(PHONE, textOnPhone));

    const fromBelow = parkingPlace(
      firstSection(PHONE, textOnPhone, { scrolled: 5000, hanging: 253 }),
    );

    expect(fromBelow).toEqual(fromTheTop);
  });

  it('ends before the text in a wide window', () => {
    useMedia(WIDE);
    const text = new DOMRect(942, 477, 432, 365);

    const { scale, x } = parkingPlace(firstSection([1440, 900], text));

    // From the point that the camera looks at, the nose is 3.07 metres to the right.
    expect(x + 3.07 * scale).toBeLessThan(text.left);
  });
});
