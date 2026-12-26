/**
 * Keeps the page behind the loading screen until the ride is there. The plain page has no jeepney,
 * and the ride does not take over while the page moves: whoever scrolled on early would never get to
 * see one.
 *
 * It only puts the class `loading` on `<html>`. The stylesheets do the rest: see `app.css` and
 * `layout/loading-screen`. `Loading` takes the class away when the ride is there. If nothing comes
 * any more, the page opens by itself, as the plain one.
 *
 * This also has to work before the app has started, and without it: `prepareAtOnce` copies the
 * function into the prerendered page. That is why it must not use anything from outside itself.
 * `tooLow`: see `media.ts`.
 */
export function holdPage(tooLow: (page: Document) => string): void {
  const { classList, style } = document.documentElement;
  const isTooLow = () => matchMedia(tooLow(document)).matches;
  if (!('WebGL2RenderingContext' in window) || isTooLow()) {
    return; // There will be no ride.
  }
  classList.add('loading');
  const open = () => classList.remove('loading');

  // How large the letters are turns out when the whole page has arrived: see `fitGiantWords`.
  document.addEventListener('readystatechange', () => isTooLow() && open());

  // How far the number on the loading screen may run ahead of what has arrived. It sets off after
  // the first picture, because the browser does not run any transitions before that.
  requestAnimationFrame(() => setTimeout(() => style.setProperty('--ahead', '15')));

  // Fifteen seconds without anything new are enough. They start again with every part of the ride
  // that arrives, and when somebody comes back to this tab: in the background nothing loads. They
  // are counted one by one, so that a browser that is busy building the ride does not run out of
  // them: all that time counts as a single second.
  let seconds = 0;
  const count = () => {
    if (document.visibilityState === 'visible' && ++seconds === 15) {
      open();
    }
    if (classList.contains('loading')) {
      setTimeout(count, 1000);
    }
  };
  setTimeout(count, 1000);
  const startAgain = () => (seconds = 0);
  document.addEventListener('partarrived', startAgain);
  document.addEventListener('visibilitychange', startAgain);

  // Without its scripts there is no ride either.
  addEventListener('error', ({ target }) => target instanceof HTMLScriptElement && open(), true);
}
