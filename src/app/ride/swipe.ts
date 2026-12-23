import { HALTS } from '../shared/places';
import { positionOf } from './layout';
import { calm, wide } from './media';
import { Page } from './page';

/** The page stands on a finished picture if it is no further away than this, in pixels. */
const NEAR = 4;

/** Shorter than this it was a slip of the finger. */
const SLIP = 24;

/** How long the page has to stand still before a swipe is over, in milliseconds. */
const STILL = 90;

/** A mark that the browser can stop on, and where it is on the page. */
interface Mark {
  readonly element: HTMLElement;
  position(): number;
}

/**
 * On a phone a swipe always comes to rest on a finished picture (`HALTS`). The browser stops by
 * itself on a mark that is near (scroll snapping, in `styles/sections.css`). A swipe that ends
 * between two marks drives on to the next one, the way the finger was going, and never back. After
 * a finger that has only stopped the page on its way, it is the nearest one.
 */
export function restOnPictures(page: Page, signal: AbortSignal): void {
  const marks = HALTS.flatMap((halts, section) =>
    halts.map((halt) => addMark(page.sections[section], section, halt)),
  );
  const isPlain = () => page.root.classList.contains('flat');
  const isOn = (mark: Mark) => Math.abs(mark.position() - scrollY) < NEAR;

  // Somebody who has zoomed in is moving over the picture, not on to the next one.
  const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.05;
  window.visualViewport?.addEventListener(
    'resize',
    () => (page.root.style.scrollSnapType = isZoomed() ? 'none' : ''),
    { signal },
  );

  let isTouching = false;
  /** Whether a swipe is still going on, the coasting after it included. */
  let isSwiping = false;
  let startedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /**
   * The mark that the page stands on lets go as soon as a finger comes down. Otherwise the browser
   * would pull a short swipe back to it.
   */
  let loose: Mark | undefined;
  const loosen = (mark: Mark | undefined) => {
    loose?.element.style.removeProperty('scroll-snap-align');
    loose = mark;
    loose?.element.style.setProperty('scroll-snap-align', 'none');
  };

  const driveOn = () => {
    if (isTouching || !isSwiping || wide.matches || isPlain() || isZoomed() || page.sheet.open) {
      return;
    }
    isSwiping = false;
    if (marks.some(isOn)) {
      loosen(undefined);
      return;
    }
    const goal = nextRest(
      marks.map((mark) => mark.position()),
      startedAt,
      scrollY,
    );
    if (goal !== undefined) {
      scrollTo({ top: goal, behavior: calm.matches ? 'instant' : 'smooth' });
    }
  };
  const waitUntilStill = () => {
    clearTimeout(timer);
    if (!isTouching && isSwiping) {
      timer = setTimeout(driveOn, STILL);
    }
  };

  const options = { signal, passive: true };
  addEventListener(
    'touchstart',
    () => {
      if (!isTouching && !wide.matches && !isPlain()) {
        loosen(marks.find(isOn));
      }
      isTouching = isSwiping = true;
      startedAt = scrollY;
      clearTimeout(timer);
    },
    options,
  );
  for (const type of ['touchend', 'touchcancel'] as const) {
    addEventListener(
      type,
      (event) => {
        isTouching = event.touches.length > 0;
        waitUntilStill();
      },
      options,
    );
  }
  addEventListener('scroll', waitUntilStill, options);
}

/** Where a swipe from `start` to `end` drives on to, given the places to rest at from top to bottom. */
export function nextRest(rests: readonly number[], start: number, end: number): number | undefined {
  const way = end - start;
  if (way > SLIP) {
    return rests.find((rest) => rest > end);
  }
  if (way < -SLIP) {
    return [...rests].reverse().find((rest) => rest < end);
  }
  const distance = (rest: number) => Math.abs(rest - end);
  return [...rests].sort((a, b) => distance(a) - distance(b))[0];
}

function addMark(parent: HTMLElement, section: number, halt: number): Mark {
  const element = document.createElement('i');
  // The jobs and the projects are never skipped, however long the swipe is.
  const isOneOfMany = (section === 3 && halt > 0) || section === 4;
  element.className = isOneOfMany ? 'rest each' : 'rest';
  element.style.setProperty('--at', String(halt));
  parent.append(element);
  return { element, position: () => Math.round(positionOf(section, halt)) };
}
