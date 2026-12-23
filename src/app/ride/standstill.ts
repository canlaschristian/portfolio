/** How often it looks where the page is, in milliseconds, and how many times that has to be the same. */
const EVERY = 80;
const TIMES = 4;

/**
 * Somebody may be reading the plain page by the time the ride is ready. It never takes its place
 * while the page moves, or while a finger is on it: the rest of that swipe would be lost.
 *
 * To be called before the ride is even fetched, because the finger may come down long before. The
 * function that it returns waits for the moment. `signal` ends the watching.
 */
export function watchForStandstill(signal: AbortSignal): () => Promise<void> {
  let fingers = 0;
  let wasTouched = false;
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) {
    addEventListener(
      type,
      ({ touches }) => {
        fingers = touches.length;
        wasTouched = true;
      },
      { signal, passive: true },
    );
  }

  return async () => {
    let position = -1;
    let still = 0;
    // At the top of a page that nobody has touched there is nothing to wait for.
    while (!signal.aborted && still < TIMES && (wasTouched || scrollY > 40)) {
      still = fingers === 0 && position === scrollY ? still + 1 : 0;
      position = scrollY;
      await new Promise((resolve) => setTimeout(resolve, EVERY));
    }
  };
}
