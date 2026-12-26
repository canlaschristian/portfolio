import { CALM, TOUCH, WIDE, tooLow } from '../shared/media';

/** Matches a landscape window; anything else gets the layout for a tall screen. */
export const wide = matchMedia(WIDE);

/** Matches a phone or a tablet. */
export const touch = matchMedia(TOUCH);

/** Matches when the visitor asked for less motion: the ride then jumps between fixed poses. */
export const calm = matchMedia(CALM);

/** Matches a window that is too low for the ride: the plain page is used instead. */
export const short = matchMedia(tooLow(document));
