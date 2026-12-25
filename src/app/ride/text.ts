import { scrolledPast, scrolledThrough } from './layout';
import { clamp, smoothstep } from './maths';
import { wide } from './media';
import { Page } from './page';
import { howFarOpen } from './projects/timing';
import { LATEST_STOP, STOPS, nearestStop } from './route';
import type { Frame } from './types';

/*
 * Which text shows at which moment. The words are plain HTML that is always there; the ride only
 * fades them, and marks the one it is telling.
 */

/** From where to where, as a share of the change from one section to the next. */
type Span = readonly [from: number, to: number];

/** For each of the five changes: when the old text leaves, and when the new one comes. */
const FADES: Readonly<Record<'wide' | 'tall', readonly { out: Span; in: Span }[]>> = {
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

export function showText(page: Page, f: Frame): void {
  fadeSections(page);
  markCurrent(page, f);
  driveRouteMap(page, f);
}

function fadeSections(page: Page): void {
  const fades = FADES[wide.matches ? 'wide' : 'tall'];
  page.fronts.forEach((front, i) => {
    const leaving = i < fades.length ? smoothstep(...fades[i].out, scrolledPast(i)) : 0;
    const coming = i > 0 ? smoothstep(...fades[i - 1].in, scrolledPast(i - 1)) : 1;
    const visible = Math.min(1 - leaving, coming);
    front.style.opacity = String(visible);
    front.classList.toggle('gone', visible < 0.3);
  });

  // The names come when their owners sit down, and leave before the camera turns away.
  const seated = Math.min(
    smoothstep(0.86, 1, scrolledPast(1)),
    1 - smoothstep(0, 0.14, scrolledPast(2)),
  );
  for (const list of page.seatLists) {
    list.style.opacity = String(seated);
  }
  page.hint.style.opacity = String(1 - smoothstep(0, 0.1, scrolledPast(0)));
}

/** Marks the service, the job and the project that the ride has come to. */
function markCurrent(page: Page, f: Frame): void {
  const mark = (elements: readonly HTMLElement[], isCurrent: (i: number) => boolean) =>
    elements.forEach((element, i) => element.classList.toggle('on', isCurrent(i)));

  const beat = f.d1 < 0.22 ? 0 : f.d1 < 0.6 ? 1 : 2;
  mark(page.beats, (i) => i === beat);

  // On a tall screen the opening card has the place to itself before the first job.
  const isOpening = !wide.matches && scrolledThrough(3) < 0.06;
  const stop = nearestStop(f.d3);
  page.intro.classList.toggle('on', isOpening);
  mark(page.jobs, (i) => i === stop && !isOpening);

  // A wide screen shows the three projects side by side.
  const project = f.d4 < 0.47 ? 0 : f.d4 < 0.73 ? 1 : 2;
  mark(page.shots, (i) => wide.matches || i === project);
  // The link on a card reaches up over its window, but not over the rain cover in front of it.
  page.shots.forEach((card, i) =>
    card.classList.toggle('open', howFarOpen(i, f, wide.matches) > 0.5),
  );
}

/** On the small road in the opening card a little jeepney drives along with the big one. */
function driveRouteMap(page: Page, f: Frame): void {
  const stop = nearestStop(f.d3);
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
  page.intro.classList.toggle('brief', scrolledThrough(3) > 0.13);
}
