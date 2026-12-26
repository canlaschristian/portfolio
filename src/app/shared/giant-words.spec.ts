import { WIDE } from './media';
import { capHeight, fitGiantWords } from './giant-words';
import { useMedia } from '../../testing/fake-media';

/**
 * A page with one giant word, 1200 by 800 pixels. The window is wider by the strip that is kept free
 * for a scrollbar: behind the loading screen `clientWidth` counts that as well.
 */
function openPage(): HTMLElement {
  document.body.innerHTML = `
    <section id="contact">
      <div class="back"><b class="word" data-height=".4 .185"></b></div>
      <div class="front"><div class="copy"></div></div>
    </section>`;
  vi.stubGlobal('innerHeight', 800);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1215);
  vi.spyOn(document.body, 'offsetWidth', 'get').mockReturnValue(1200);
  return document.querySelector('section')!;
}

/** How wide the word is at its natural width, and how high the text is. */
function measure(sizes: { word: number; copy: number }): void {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(sizes.word);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.className === 'copy' ? sizes.copy : 800;
  });
}

/** A browser that draws all letters larger than the page asks for. */
function enlargeLetters(by: number): void {
  const real = getComputedStyle;
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    (element) =>
      new Proxy(real(element), {
        get: (style, key) =>
          key === 'fontSize' ? `${parseFloat(style.fontSize) * by}px` : Reflect.get(style, key),
      }),
  );
}

describe('fitGiantWords', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('style');
  });

  it('stretches a word across the page, at the height that it asks for', () => {
    useMedia(WIDE);
    document.documentElement.className = '';
    const section = openPage();
    measure({ word: 240, copy: 200 });

    fitGiantWords();

    expect(capHeight(section)).toBeCloseTo(0.4 * 800);
    // 240 pixels at a letter height of 80, so 960 at 320, stretched to 94.5% of the page.
    const word = section.querySelector<HTMLElement>('.word')!;
    expect(word.style.transform).toBe(`translateX(-50%) scaleX(${1134 / 960})`);
    expect(section.classList.contains('beside')).toBe(false);
  });

  it('makes a word lower when the text needs the room', () => {
    useMedia(WIDE);
    document.documentElement.className = '';
    const section = openPage();
    measure({ word: 240, copy: 440 });

    fitGiantWords();

    expect(capHeight(section)).toBeLessThan(0.4 * 800);
    expect(section.classList.contains('beside')).toBe(false);
  });

  it('puts a word beside the text when there is no room above it', () => {
    useMedia(WIDE);
    document.documentElement.className = '';
    const section = openPage();
    measure({ word: 240, copy: 680 });

    fitGiantWords();

    expect(section.classList.contains('beside')).toBe(true);
  });

  it('gives a word the same size on a phone that enlarges all letters, and says by how much', () => {
    useMedia(WIDE);
    document.documentElement.className = '';
    const section = openPage();
    measure({ word: 240 * 1.3, copy: 200 });
    enlargeLetters(1.3);

    fitGiantWords();

    expect(capHeight(section)).toBeCloseTo(0.4 * 800);
    const word = section.querySelector<HTMLElement>('.word')!;
    expect(parseFloat(word.style.fontSize)).toBeCloseTo((0.4 * 800) / 0.8 / 1.3);
    const stretch = Number(/scaleX\((.+)\)/.exec(word.style.transform)?.[1]);
    expect(stretch).toBeCloseTo(1134 / 960);
    expect(document.documentElement.style.getPropertyValue('--enlarged')).toBe('1.3');
  });

  it('works as a copy, with nothing around it: the prerendered page carries one', () => {
    useMedia(WIDE);
    const section = openPage();
    measure({ word: 240, copy: 200 });

    new Function(`(${fitGiantWords})()`)();

    expect(capHeight(section)).toBeGreaterThan(0);
  });
});
