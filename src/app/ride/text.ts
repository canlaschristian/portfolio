import { hasOwnPace } from './keep-up';
import { layout, scrolledPast, scrolledThrough, through } from './layout';
import { clamp, smoothstep } from './maths';
import { wide } from './media';
import { Page } from './page';
import { howFarOpen } from './projects/timing';
import { LATEST_STOP, STOPS, nearestStop } from './route';
import type { Frame } from './types';

/*
 * Which text shows at which moment. The words are plain HTML that is always there; the ride only
 * fades them, and marks the one it is telling.
 *
 * On a phone a swipe brings the page to a place before the picture gets there. An old text leaves
 * with the page, and the next one waits until the jeepney is out of its way.
 */

/** From where to where, as a share of the change from one section to the next. */
type Span = readonly [from: number, to: number];

/** For each of the five changes: when the old text leaves, and when the new one comes. */
type Fades = readonly { readonly out: Span; readonly in: Span }[];

const FADES: Readonly<Record<'wide' | 'tall', Fades>> = {
  wide: [
    { out: [0.03, 0.16], in: [0.42, 0.86] },
    { out: [0.03, 0.16], in: [0.42, 0.86] },
    { out: [0.03, 0.16], in: [0.42, 0.86] },
    { out: [0.03, 0.16], in: [0.86, 1] },
    { out: [0, 0.1], in: [0.42, 0.86] },
  ],
  tall: [
    { out: [0.02, 0.14], in: [0.42, 0.86] },
    { out: [0.02, 0.14], in: [0.84, 1] },
    { out: [0, 0.12], in: [0.42, 0.86] },
    { out: [0.02, 0.14], in: [0.7, 1] },
    { out: [0, 0.1], in: [0.42, 0.86] },
  ],
};

/**
 * After a swipe on a phone the text is in its place at once. It only waits for the picture until the
 * jeepney is out of its way: `in` is for the next text, and `out`, backwards, for the one before.
 */
const OUT_OF_THE_WAY: Fades = [
  { out: [0.15, 0.4], in: [0.5, 0.75] },
  { out: [0.1, 0.35], in: [0.6, 0.8] },
  { out: [0, 0.12], in: [0.45, 0.75] },
  { out: [0.1, 0.4], in: [0.4, 0.65] },
  { out: [0, 0.1], in: [0.5, 0.75] },
];

export function showText(page: Page, f: Frame): void {
  fadeSections(page);
  markCurrent(page, f);
  driveRouteMap(page, f);
}

function fadeSections(page: Page): void {
  const fades = FADES[wide.matches ? 'wide' : 'tall'];
  const waits = hasOwnPace() ? OUT_OF_THE_WAY : fades;
  page.fronts.forEach((front, i) => {
    const visible = Math.min(strength(i, fades, layout.page), strength(i, waits, layout.scroll));
    front.style.opacity = String(visible);
    front.classList.toggle('gone', visible < 0.3);
  });

  // The names come when their owners sit down, and leave before the camera turns away.
  const seated = Math.min(alreadyThere(2, [0.86, 1]), stillThere(2, [0, 0.14]));
  for (const list of page.seatLists) {
    list.style.opacity = String(seated);
  }
  page.hint.style.opacity = String(stillThere(0, [0, 0.1]));
}

/** How clearly the text of section `i` shows at a scroll position, 0 to 1. */
function strength(i: number, fades: Fades, position: number): number {
  const leaving = i < fades.length ? smoothstep(...fades[i].out, scrolledPast(i, position)) : 0;
  const coming = i > 0 ? smoothstep(...fades[i - 1].in, scrolledPast(i - 1, position)) : 1;
  return Math.min(1 - leaving, coming);
}

/** How much of something is still there that leaves during a part of the change after section `i`. */
export function stillThere(i: number, span: Span): number {
  return 1 - smoothstep(...span, Math.max(scrolledPast(i), scrolledPast(i, layout.page)));
}

/** How much of something is there already that comes during a part of the change to section `i`. */
function alreadyThere(i: number, span: Span): number {
  return smoothstep(...span, Math.min(scrolledPast(i - 1), scrolledPast(i - 1, layout.page)));
}

/**
 * Marks the service, the job and the project that the page has come to. It does not wait for the
 * picture: so a swipe is answered at once, and there is something to read while the jeepney drives.
 */
function markCurrent(page: Page, f: Frame): void {
  const mark = (elements: readonly HTMLElement[], isCurrent: (i: number) => boolean) =>
    elements.forEach((element, i) => element.classList.toggle('on', isCurrent(i)));

  const work = through(1, layout.page);
  const beat = work < 0.22 ? 0 : work < 0.6 ? 1 : 2;
  mark(page.beats, (i) => i === beat);

  // On a tall screen the opening card has the place to itself before the first job.
  const isOpening = !wide.matches && scrolledThrough(3, layout.page) < 0.06;
  const stop = nearestStop(through(3, layout.page));
  page.intro.classList.toggle('on', isOpening);
  mark(page.jobs, (i) => i === stop && !isOpening);

  // A wide screen shows the three projects side by side.
  const shown = through(4, layout.page);
  const project = shown < 0.47 ? 0 : shown < 0.73 ? 1 : 2;
  mark(page.shots, (i) => wide.matches || i === project);
  // The link on a card reaches up over its window, but not over the rain cover in front of it.
  page.shots.forEach((card, i) =>
    card.classList.toggle('open', howFarOpen(i, f, wide.matches) > 0.5),
  );
}

/** On the small road in the opening card a little jeepney drives along with the big one. */
function driveRouteMap(page: Page, f: Frame): void {
  const stop = nearestStop(through(3, layout.page));
  page.years.forEach((year, i) => {
    if (i === stop && !year.hasAttribute('aria-current')) {
      year.setAttribute('aria-current', 'step');
    } else if (i !== stop) {
      year.removeAttribute('aria-current');
    }
  });
  const first = STOPS[0].at;
  const way = clamp((f.travelled - first) / (LATEST_STOP.at - first));
  page.routeMap.style.setProperty('--go', way.toFixed(4));
  // After the first stop the opening line makes room.
  page.intro.classList.toggle('brief', scrolledThrough(3, layout.page) > 0.13);
}
