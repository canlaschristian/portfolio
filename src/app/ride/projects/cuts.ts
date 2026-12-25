/*
 * The heading of Projects lies over the picture and cuts the jeepney off at the top. That looks right
 * at a few heights only: anywhere else it would slice through something.
 */

/** Above the load on the roof, at the edge of the roof, and above the windows. In metres. */
const CUTS = [2.63, 2.2, 1.97];

/** Leaves the most room for the windows. */
export const LOWEST_CUT = Math.min(...CUTS);

/** The windows are large enough at this share of the size that they could have. */
export const LARGE_ENOUGH = 0.75;

export interface Cut {
  /** The height at which the picture is cut off, in metres. */
  readonly top: number;
  /** How large the picture is then, in pixels to the metre. */
  readonly scale: number;
}

/**
 * The more of the jeepney is in the picture, the smaller the windows get. This takes the highest cut
 * that keeps them large enough.
 *
 * `scaleFor`: how many pixels a metre gets if the picture is cut off at `top`.
 */
export function chooseCut(scaleFor: (top: number) => number): Cut {
  const cuts = CUTS.map((top) => ({ top, scale: scaleFor(top) }));
  const largest = Math.max(...cuts.map(({ scale }) => scale));
  // If there is no room at all, none of them will do.
  return cuts.find(({ scale }) => scale >= LARGE_ENOUGH * largest) ?? cuts[0];
}
