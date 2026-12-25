/**
 * The largest scale at which a picture and the cards below it fit, from `most` down to `least`.
 *
 * In a smaller picture the cards are narrower, so their text may need another line, and that takes
 * room from the picture again. This goes on until the cards no longer get higher.
 *
 * `fittingWith`: tries on the cards of one scale, and says for which scale they leave room.
 */
export function largestFit(
  most: number,
  least: number,
  fittingWith: (scale: number) => number,
): number {
  let scale = most;
  let fitting = fittingWith(scale);
  while (fitting < scale && scale > least) {
    scale = Math.max(fitting, least);
    fitting = fittingWith(scale);
  }
  return Math.min(scale, fitting);
}
