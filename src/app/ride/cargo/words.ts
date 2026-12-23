import { LetteringOptions, SIGN_FONT } from '../painting';

/**
 * The words on the load. There is one piece for each job in `content/experience.ts`, in the same
 * order, and its word says what that job brought. A long word is squeezed until it fits.
 */
export const WORDS = {
  suitcase: 'POLICY',
  /** In two lines. */
  parcel: ['WORD', 'PRESS'],
  basket: 'SQL',
  crate: 'REVIEWS',
  mat: 'AI',
} as const;

/** How they are painted: in one flat colour, as if through a stencil. */
export const STENCIL: LetteringOptions = {
  font: SIGN_FONT,
  face: '#2a1a14',
  shade: null,
  line: null,
  gloss: false,
};
