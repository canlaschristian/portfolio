import type { Drives } from './drives';
import { hasOwnPace } from './keep-up';
import { layout } from './layout';
import { lerp } from './maths';
import { DRAWN } from './measure';
import type { Opening } from './opening';
import type { Page } from './page';

/**
 * Brings the page to a moment of the opening: the drawing, the road and the words of the loading
 * screen, the giant word with the text below it, and the menu. `null`: there is no opening, or it
 * is over.
 *
 * They only hear how far each of them is. What that means is in their stylesheets, under the class
 * `opening` on <html>. When that class goes, nothing of it counts any more.
 */
export function showOpening(page: Page, opening: Opening | null): void {
  const { classList } = page.root;
  if (opening) {
    classList.add('opening');
    page.loadingScreen.hidden = false;
    // Not `inert`: the Tab key would pass it by. That key makes haste, so the menu soon appears.
    page.menu.style.pointerEvents = opening.menu < 0.5 ? 'none' : '';
    tell(page, opening);
  } else if (classList.contains('opening')) {
    classList.remove('opening');
    page.loadingScreen.hidden = !classList.contains('loading');
    page.menu.style.pointerEvents = '';
  }
}

function tell(page: Page, { light, road, fall, word, menu }: Opening): void {
  const set = ({ style }: HTMLElement, property: string, value: number, unit = '') =>
    style.setProperty(property, value.toFixed(4) + unit);
  const { ground, scale } = layout.drawing!;
  /** A little more than from one edge of the window to the other. */
  const whole = (1.04 * layout.width) / (DRAWN.road * scale);

  set(page.curtain, '--light', (light + DRAWN.middle) * 100);
  set(page.drawing, '--light', (light + DRAWN.middle) * 100);
  set(page.road, '--sunk', road.y - ground, 'px');
  set(page.road, '--long', lerp(1, whole, road.reach));
  set(page.road, '--thick', road.thick);
  set(page.message, '--fall', fall);
  set(page.words.hero, '--aside', word.x, 'px');
  set(page.words.hero, '--down', word.y, 'px');
  set(page.copies[0], '--down', word.y, 'px');
  set(page.menu, '--shown', menu);
}

/** What somebody does who does not want to wait. */
const IMPATIENCE = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'];

/** The page belongs to the visitor again after so many milliseconds, whatever happens. */
const LATEST = 2500;

/**
 * Looks after the opening while it runs: it hurries as soon as the visitor does something, and it
 * never stands in the way for good, not even if nothing is drawn any more. When it is over in time,
 * none of this has any effect. `signal` ends it.
 */
export function attendOpening(page: Page, drives: Drives, signal: AbortSignal): void {
  const listening = new AbortController();
  const finish = () => {
    clearTimeout(timer);
    listening.abort();
    drives.skipOpening();
    showOpening(page, null);
  };
  const timer = setTimeout(finish, LATEST);
  signal.addEventListener('abort', finish, { signal: listening.signal });

  // After the End key, for example, the first screen is out of sight, and so is all of this. But
  // after a swipe on a phone the picture is still there: it follows in its own time.
  const isOutOfSight = () => (hasOwnPace() ? layout.scroll : scrollY) > layout.height;
  const goOn = () => (isOutOfSight() ? finish() : drives.hurry());
  for (const type of IMPATIENCE) {
    addEventListener(type, goOn, { signal: listening.signal, passive: true });
  }
}
