import { layout } from './layout';
import { wide } from './media';
import { Page } from './page';

/** Measures the page into `layout`. */
export function measurePage(page: Page): void {
  layout.width = page.root.clientWidth;
  layout.height = page.fronts[0].offsetHeight;
  layout.tallHeight = page.backdrop.offsetHeight;
  layout.sections = page.sections.map((section) => ({
    top: section.offsetTop,
    hold: Math.max(0, section.offsetHeight - layout.tallHeight),
  }));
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
