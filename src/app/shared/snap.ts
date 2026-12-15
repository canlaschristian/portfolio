/**
 * A section this many pixels taller than the screen can be scrolled through comfortably.
 * `.snap-tall` in styles.css stretches a section to exactly this much more.
 */
const CLEARLY_TALLER = 150;

/**
 * Whether a section of this height must be stretched before the page may snap from
 * section to section.
 *
 * Mandatory snapping hides whatever overflows a section that is only slightly taller
 * than the screen. A section is fine when it fits, and fine when it is clearly taller:
 * the browser then lets the visitor scroll through it before snapping on. One in between
 * is stretched until it is clearly taller.
 */
export function needsStretching(sectionHeight: number, viewportHeight: number): boolean {
  return sectionHeight > viewportHeight + 1 && sectionHeight < viewportHeight + CLEARLY_TALLER;
}

/** What a turn of the mouse wheel needs to know about the page. All in pixels. */
export interface Page {
  viewportHeight: number;
  /** Every section, from the top of the page down. */
  sections: readonly { top: number; height: number }[];
  /** The furthest the page scrolls. */
  end: number;
}

/** Where a turn of the mouse wheel takes the page. */
export interface WheelMove {
  to: number;
  /** True when the page stops there; false while it scrolls through a section taller than the screen. */
  rests: boolean;
}

/** Positions this close are the same place: a browser rests a fraction of a pixel off. */
const NEAR = 2;

/**
 * Where turning the mouse wheel by `delta` pixels takes the page from `from`, or `null`
 * when there is nowhere to go.
 *
 * The page stops at the start of every section and at its own end. A section taller than
 * the screen scrolls as usual in between: from its start until its end reaches the bottom
 * of the screen, where the page stops once more before it moves on.
 */
export function wheelMove(page: Page, from: number, delta: number): WheelMove | null {
  const down = delta > 0;
  const stops = [page.end];

  for (const section of page.sections) {
    const start = Math.min(section.top, page.end);
    const end = Math.min(section.top + section.height - page.viewportHeight, page.end);
    stops.push(start);
    if (end - start <= NEAR) {
      continue; // It fits the screen.
    }
    stops.push(end);

    const scrollsOn = down
      ? from >= start - NEAR && from < end - NEAR
      : from > start + NEAR && from <= end + NEAR;
    if (scrollsOn) {
      const edge = down ? end : start;
      const to = from + delta;
      const left = down ? edge - to : to - edge;
      // Less than another turn short of the edge: go all the way, rather than leave a sliver.
      return left < Math.abs(delta) ? { to: edge, rests: true } : { to, rests: false };
    }
  }

  const ahead = stops.filter((stop) => (down ? stop > from + NEAR : stop < from - NEAR));
  if (!ahead.length) {
    return null;
  }
  return { to: down ? Math.min(...ahead) : Math.max(...ahead), rests: true };
}
