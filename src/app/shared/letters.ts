/** The letters of the page. The ride needs them too, because it paints them on the jeepney. */
const LETTERS = [
  '900 90px "Sansita Swashed"',
  '900 90px "Big Shoulders Display"',
  '800 40px "Big Shoulders Display"',
  '400 16px "Geist Variable"',
];

/**
 * Resolves once the page has its final measures: all styles apply, and the letters are there, or
 * will not come.
 */
export async function lettersArrived(document: Document): Promise<void> {
  // The browser fetches the full stylesheet after the first paint, but before `load`.
  if (document.readyState !== 'complete') {
    await new Promise((resolve) =>
      document.defaultView!.addEventListener('load', resolve, { once: true }),
    );
  }
  await Promise.allSettled(LETTERS.map((letters) => document.fonts?.load(letters)));
}
