import { type Drawing, layout } from './layout';
import { wide } from './media';
import { Page } from './page';

/**
 * The drawing in `boarding.html`, in metres: how long it is, where the jeepney has its middle, and
 * how long the road is under it.
 */
export const DRAWN = { length: 6.2, middle: 3, road: 9.32 };

/** Measures the page into `layout`. */
export function measurePage(page: Page): void {
  const { offsetWidth: width, offsetHeight: tallHeight } = page.backdrop;
  const isOtherWindow = width !== layout.width || tallHeight !== layout.tallHeight;
  layout.width = width;
  layout.height = page.fronts[0].offsetHeight;
  layout.tallHeight = tallHeight;
  layout.sections = page.sections.map((section) => ({
    top: section.offsetTop,
    hold: Math.max(0, section.offsetHeight - layout.tallHeight),
  }));
  if (page.root.classList.contains('loading')) {
    layout.drawing = findDrawing(page);
  } else if (isOtherWindow) {
    layout.drawing = null; // Everything has another place now, so this ends the opening.
  }
}

/**
 * The jeepney on the loading screen. The live one takes its place when the page opens, if the text
 * of the first screen begins below the road, which hides it until then. Very large letters leave no
 * room for that.
 */
function findDrawing({ drawing, road, copies }: Page): Drawing | null {
  const { top: ground, bottom } = road.getBoundingClientRect();
  if (copies[0].getBoundingClientRect().top < bottom) {
    return null;
  }
  const { left, width } = drawing.getBoundingClientRect();
  const scale = width / DRAWN.length;
  return { x: left + DRAWN.middle * scale, ground, scale };
}

/** How high the tallest job card is. */
export function tallestJob(page: Page): number {
  return Math.max(...page.jobs.map((job) => job.offsetHeight));
}

/**
 * In a low window the opening line of Experience gives way to the job cards (`tight`), and then
 * the heading as well (`tighter`): the menu underlines it, and the years stay.
 */
export function makeRoomForJobs(page: Page): void {
  const { intro, openingLine, jobs } = page;
  const room = intro.parentElement!.offsetHeight;
  intro.classList.remove('tight', 'tighter');

  // The line may be folding away at the moment. It counts with its full height.
  openingLine.style.cssText = 'transition: none; max-height: none';
  const whole = intro.offsetHeight;
  intro.classList.add('tight');
  const withoutLine = intro.offsetHeight;
  openingLine.style.cssText = '';

  const isTighter = wide.matches && withoutLine + 6 + tallestJob(page) > room;
  intro.classList.toggle('tighter', isTighter);
  const isTight = isTighter || (wide.matches && whole + 10 + jobs[0].offsetHeight > room);
  intro.classList.toggle('tight', isTight);
}

/** The scroll position at which the page ends, and those at which its sections do. */
export function sectionEnds(page: Page): string {
  return page.sections.map((section) => section.offsetTop + section.offsetHeight).join();
}
