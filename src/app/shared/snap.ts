/**
 * A section this many pixels taller than the screen is meant to be scrolled through.
 * Work is the one section that is: on a 1080px-high screen it is about 156px taller.
 */
const CLEARLY_TALLER = 150;

/**
 * Whether one-section-per-scroll snapping is safe for the given section heights.
 *
 * Mandatory snapping hides whatever overflows a section that is only slightly taller
 * than the screen, so every section must either fit or be clearly taller (the browser
 * then lets the visitor scroll inside it before snapping on).
 */
export function fitsStrictSnap(sectionHeights: readonly number[], viewportHeight: number): boolean {
  return sectionHeights.every(
    (height) => height <= viewportHeight + 1 || height >= viewportHeight + CLEARLY_TALLER,
  );
}
