import type { Journey } from '../shared/journey';
import type { Loading } from '../shared/loading';
import { hasPainted } from '../shared/waiting';
import type { Engine } from './engine';
import { followPage } from './follow-page';
import { layout } from './layout';
import { short } from './media';
import type { Page } from './page';
import { restOnPictures } from './swipe';

/**
 * Up to here the page has been the plain one, and nobody but `journey` has looked after it. Now it
 * turns into the ride, all in one go, so that nobody ever sees a page that is half of each.
 *
 * Mostly it does so unseen, behind the loading screen, and the first picture is drawn there as well:
 * that one takes the longest. The page opens when all passengers are seated. But if it has opened
 * before, somebody may be reading it, and nothing changes as long as it moves. `pageStandsStill`
 * waits for that.
 *
 * `signal` ends the ride. Resolves to `false` if that happens before it has started.
 */
export async function takeOver(
  page: Page,
  engine: Engine,
  { journey, loading }: { readonly journey: Journey; readonly loading: Loading },
  pageStandsStill: () => Promise<void>,
  signal: AbortSignal,
): Promise<boolean> {
  const isHeld = loading.isGoingOn();
  if (!isHeld) {
    await pageStandsStill();
  }
  if (signal.aborted) {
    return false;
  }

  restOnPictures(page, signal);
  journey.board(engine);
  engine.measure();
  if (!short.matches) {
    journey.bring();
    layout.scroll = scrollY;
    engine.appear();
  }
  followPage(page, engine, journey, signal);

  if (isHeld) {
    keepClosed(page, loading);
    await loading.everybodySeated();
    await hasPainted();
    await pageStandsStill(); // The rest of a swipe that has begun by now would be lost.
    if (signal.aborted) {
      return false;
    }
  }
  loading.end();
  engine.start();
  return true;
}

/** The browser paints the page behind the loading screen now, but the Tab key must not get there. */
function keepClosed({ menu, sections }: Page, loading: Loading): void {
  const covered = [menu, ...sections];
  const cover = (isCovered: boolean) => covered.forEach((part) => (part.inert = isCovered));
  cover(true);
  void loading.whenOver().then(() => cover(false));
}
