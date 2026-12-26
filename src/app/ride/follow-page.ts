import type { Journey } from '../shared/journey';
import type { Engine } from './engine';
import { layout, placeAt } from './layout';
import { sectionEnds } from './measure';
import { calm, short, wide } from './media';
import type { Page } from './page';

/**
 * Tells the engine when the page is scrolled or changes its shape. For when the engine is running
 * and has measured the page. `signal` ends it.
 */
export function followPage(
  page: Page,
  engine: Engine,
  journey: Journey,
  signal: AbortSignal,
): void {
  const options = { signal, passive: true };
  const isPlain = () => page.root.classList.contains('flat');

  let measured = sizes(page);
  const measure = () => {
    engine.measure();
    measured = sizes(page);
  };

  addEventListener(
    'scroll',
    () => {
      if (!isPlain()) {
        journey.note(placeAt(scrollY));
      }
      engine.wake();
    },
    options,
  );

  addEventListener(
    'resize',
    () => {
      const isSameSize =
        layout.width === page.backdrop.offsetWidth &&
        layout.tallHeight === page.backdrop.offsetHeight;
      if (isPlain() === short.matches && (isPlain() || isSameSize)) {
        return; // Only the address bar of a phone has come or gone.
      }
      measure();
      journey.bring();
      layout.scroll = scrollY;
      engine.wake();
    },
    options,
  );

  for (const query of [calm, wide]) {
    query.addEventListener(
      'change',
      () => {
        measure();
        engine.wake();
      },
      options,
    );
  }

  // Larger letters, or letters that arrive late, need another place for the jeepney.
  const observer = new ResizeObserver(() => {
    if (measured === sizes(page)) {
      return;
    }
    measure();
    if (!isPlain()) {
      // Measuring has emptied the canvas, and the loop has already had its turn in this frame.
      engine.draw();
    }
  });
  observer.observe(page.main);
  observer.observe(page.copies[0]);
  signal.addEventListener('abort', () => observer.disconnect());
}

/** What changes with the letters: the sections of the plain page, and the first text in the ride. */
function sizes(page: Page): string {
  const { offsetWidth, offsetHeight } = page.copies[0];
  return [sectionEnds(page), offsetWidth, offsetHeight].join();
}
