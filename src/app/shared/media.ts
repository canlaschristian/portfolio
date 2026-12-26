/*
 * The media queries that decide which shape the page takes.
 * The stylesheets use the same ones, so change them there as well.
 */

/** A landscape window with room beside the text. Anything else gets the layout for a tall screen. */
export const WIDE = '(min-aspect-ratio: 1/1) and (min-width: 800px)';

/** Moved with a finger: a phone or a tablet. */
export const TOUCH = '(hover: none) and (pointer: coarse)';

/** The visitor asked their system to minimise motion. */
export const CALM = '(prefers-reduced-motion: reduce)';

/**
 * Too low for the ride: the plain page is used instead. Where a browser draws all letters larger,
 * the texts need a higher window; see `fitGiantWords`, which finds out by how much.
 */
export function tooLow({ documentElement: { style } }: Document): string {
  const enlarged = parseFloat(style.getPropertyValue('--enlarged')) || 1;
  return `(max-height: ${Math.round(520 * enlarged) - 1}px)`;
}
