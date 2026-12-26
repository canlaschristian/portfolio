import { cutTo, layout } from './layout';
import { approach } from './maths';
import { calm, touch, wide } from './media';
import { settle } from './motion';
import { EAGERNESS, rideOn } from './timetable';

/** Further than this nobody has scrolled in one go: it was a jump, in heights of the window. */
const JUMP = 2.5;

/** The picture is where the page is when it is no further away than this, in pixels. */
const THERE = 0.3;

/**
 * Whether every scene takes its time. That is so on a phone, where a swipe is over in no time. A
 * mouse wheel or a trackpad drives the ride as fast or as slowly as the visitor likes.
 */
export function hasOwnPace(): boolean {
  return touch.matches && !wide.matches;
}

/**
 * Scrolls the page. `isSmooth`: so that one sees the way. Otherwise a phone cuts: whoever follows a
 * link wants to be there, and to read.
 */
export function scrollPage(top: number, isSmooth: boolean): void {
  if (Math.abs(top - scrollY) > 4) {
    scrollTo({ top, behavior: isSmooth && !calm.matches ? 'smooth' : 'instant' });
  }
  if (!isSmooth && hasOwnPace()) {
    cutTo(scrollY);
    settle();
  }
}

/** Lets the picture follow the page for `dt` seconds. A jump of the page is a cut. */
export function keepUp(dt: number): void {
  const last = layout.page;
  const page = (layout.page = scrollY);
  const far = Math.abs(page - (hasOwnPace() ? last : layout.scroll));
  if (calm.matches || far > layout.height * JUMP) {
    cutTo(page);
    return;
  }
  const next = hasOwnPace()
    ? rideOn(layout.scroll, page, dt)
    : approach(layout.scroll, page, EAGERNESS, dt);
  layout.scroll = Math.abs(page - next) < THERE ? page : next;
}
