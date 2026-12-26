/**
 * Fits the giant words to the page: each one is squeezed or stretched to fill the board, the way
 * jeepney painters do it. What it finds is left on the page, for the stylesheets and for
 * `capHeight`: the height of the letters, the class `beside` on a section whose word had to move
 * next to the text, and `--enlarged`: how much larger than the page asks for this browser draws all
 * letters. Phones have a setting for that, and it must not change what is part of the picture.
 *
 * This also runs before the app has started, so that nothing moves when it does: `prepareAtOnce`
 * copies the function into the prerendered page. That is why it must not use anything from outside
 * itself.
 */
export function fitGiantWords(): void {
  const root = document.documentElement;
  const wide = matchMedia('(min-aspect-ratio: 1/1) and (min-width: 800px)').matches;
  const flat = root.classList.contains('flat');
  // Not `clientWidth`: while the page is held, that one counts the strip kept free for a scrollbar.
  const pageWidth = document.body.offsetWidth;

  for (const word of document.querySelectorAll<HTMLElement>('.word')) {
    word.classList.remove('two');
    const section = word.closest('section');
    const front = section?.querySelector<HTMLElement>('.front');
    const copy = section?.querySelector<HTMLElement>('.copy');
    if (!section || !front || !copy || !word.offsetWidth) {
      continue; // A word that is not on show, such as the one that is painted on the jeepney.
    }
    const isHero = section.id === 'top';
    const isTools = section.id === 'tools';
    /** On the plain page only the first screen is still laid out like the ride. */
    const plain = flat && !(isHero && innerHeight >= 520);
    const height = plain ? innerHeight : front.offsetHeight;
    const isLowHero = plain && isHero;

    // The wanted height of the letters, as a share of the screen: first for wide, then for tall.
    const [shareWide, shareTall] = word.dataset['height']!.split(' ').map(Number);
    const most = (isLowHero ? 0.3 : wide ? shareWide : shareTall) * height;
    const room =
      height - 58 - copy.offsetHeight - parseFloat(getComputedStyle(front).paddingBottom);

    word.style.transform = 'none';
    word.style.fontSize = '100px';
    const enlarged = parseFloat(getComputedStyle(word).fontSize) / 100;
    root.style.setProperty('--enlarged', String(enlarged));
    /** How wide the word is for each pixel of letter height. */
    const natural = word.offsetWidth / (80 * enlarged);

    let high = isTools ? most : Math.min(most, wide ? (room - 24) / 1.075 : room - 200);
    if (plain && high < 90) {
      high = most;
    }
    high = Math.max(44, high);

    let full = pageWidth * 0.945;
    let left = 50;
    let stretch = full / (natural * high);
    const mostStretch = isLowHero ? 2.4 : isHero ? 1.9 : 1.7;
    if (stretch > mostStretch && wide && !plain) {
      // No height left above the text: the word moves beside it.
      high = shareWide * height;
      full = pageWidth * 0.59;
      left = 66.5;
      stretch = full / (natural * high);
    }
    stretch = Math.min(mostStretch, stretch);
    if (stretch < 0.6) {
      high = full / (natural * 0.6);
      stretch = 0.6;
    }

    section.style.setProperty('--cap', `${high}px`);
    section.classList.toggle('beside', left > 60);
    word.style.left = `${left}%`;
    word.style.fontSize = `${high / 0.8 / enlarged}px`;
    word.style.transform = `translateX(-50%) scaleX(${stretch})`;
    // SAKAY NA stands in two lines beside the seats. The ride gives them their sizes.
    word.classList.toggle('two', isTools && wide && !flat);
  }
}

/** How high the letters of a section's giant word are, in pixels. */
export function capHeight(section: HTMLElement): number {
  return parseFloat(section.style.getPropertyValue('--cap'));
}
