import { Color } from 'three';
import { PALETTE } from '../palette';
import type { Build } from './figure/body';
import type { Garment, Haircut, Look, Rest, Slot } from './figure/look';

/* Who the people are, and what they wear. This is the place to give somebody another shirt. */

const { cobalt, cream, green, ink, pink, red, sky, teal, yellow } = PALETTE;

// Skin
const TAN = '#c69274';
const LIGHT = '#dcb08c';
const BROWN = '#a9744f';
const DARK = '#8a5a3c';

// Hair
const BLACK = '#1b1513';
const CHESTNUT = '#3a251b';

// Clothes, next to the bright colours of the palette
const DENIM = '#3b4f78';
const NAVY = '#26304c';
const KHAKI = '#a8966f';
const GREY = '#5d6270';
const OLIVE = '#5f6246';
const CHARCOAL = '#2b2d37';
const WHITE = '#f4f1ea';

/** What may be special about somebody. Everything they have on them is given by its colour. */
interface Details {
  /** A skirt instead of trousers. */
  readonly skirt?: boolean;
  /** Tied hair in a knot instead of a tail. */
  readonly knot?: boolean;
  /** The colour of the hair, if it is not black. */
  readonly dye?: string;
  readonly shoes?: string;
  readonly cap?: string;
  readonly collar?: string;
  /** An office ID on a lace. */
  readonly lace?: string;
  readonly card?: string;
  readonly towel?: string;
  readonly bag?: string;
  readonly phone?: string;
  /** What the hands do in the seat. */
  readonly rest?: Rest;
  /** Holds on to the rail by the door. */
  readonly grip?: boolean;
}

/** `size`: 1 is 1.4 m. `legs`: the colour of the trousers or the skirt. */
function person(
  build: Build,
  size: number,
  skin: string,
  haircut: Haircut,
  shirt: string,
  legs: string,
  details: Details = {},
): Look {
  const { skirt, knot, dye = BLACK, rest = 'lap', grip = false, ...things } = details;
  const { collar, lace, towel, bag, phone } = things;

  const wears: Garment[] = [build, skirt ? 'skirt' : 'trousers', haircut];
  if (collar || lace || towel || bag || phone) {
    wears.push('belongings');
  }
  const colours: Partial<Record<Slot, string | Color>> = {
    skin,
    arms: skin,
    hair: dye,
    top: shirt,
    legs,
    shoes: CHARCOAL,
    soles: WHITE,
    ...things,
  };
  if (haircut === 'tied') {
    colours[knot ? 'bun' : 'tail'] = dye;
  }
  if (bag) {
    colours.pocket = new Color(bag).multiplyScalar(0.6);
  }
  return { build, size, wears, colours, rest, grip };
}

/**
 * Who sits where: the kerb side from the rear to the front, then the other side. No two neighbours
 * look alike, and whoever passes on the fare has nothing in their hands.
 */
// prettier-ignore
export const PASSENGERS: readonly Look[] = [
  //     build    size  skin   haircut  shirt   legs      what is special
  person('woman', 0.98, BROWN, 'long',  cream,  KHAKI,    { shoes: WHITE }), // pays, and gets off at the end
  person('man',   1.02, BROWN, 'crop',  cobalt, CHARCOAL, { collar: cobalt, phone: ink, rest: 'phone' }),
  person('woman', 0.95, TAN,   'bob',   pink,   NAVY,     { skirt: true, lace: WHITE, card: WHITE, rest: 'clasp' }),
  person('woman', 0.98, TAN,   'tied',  green,  DENIM), // passes the fare on
  person('man',   1,    DARK,  'cap',   WHITE,  GREY,     { cap: cobalt }),
  person('man',   1.03, TAN,   'sweep', sky,    CHARCOAL, { bag: NAVY, rest: 'hug' }),
  person('woman', 0.97, LIGHT, 'tied',  yellow, DENIM,    { dye: CHESTNUT, rest: 'clasp' }),
  person('man',   1.01, BROWN, 'crop',  teal,   KHAKI,    { collar: teal }), // passes the fare on

  person('man',   1.01, TAN,   'sweep', WHITE,  OLIVE,    { collar: WHITE, grip: true }),
  person('woman', 0.96, BROWN, 'tied',  yellow, CHARCOAL, { skirt: true, knot: true, rest: 'clasp' }),
  person('man',   1.03, TAN,   'crop',  cobalt, GREY), // passes the fare on
  person('woman', 0.97, LIGHT, 'long',  green,  DENIM,    { dye: CHESTNUT, lace: WHITE, card: WHITE, rest: 'clasp' }),
  person('man',   1,    DARK,  'cap',   WHITE,  NAVY,     { cap: green, bag: OLIVE, rest: 'hug' }),
  person('woman', 0.98, TAN,   'bob',   pink,   NAVY), // passes the fare on
  person('man',   1.02, BROWN, 'crop',  cobalt, KHAKI,    { collar: WHITE, phone: ink, rest: 'phone' }),
  person('woman', 0.95, LIGHT, 'tied',  cream,  NAVY,     { skirt: true, knot: true, rest: 'clasp' }),
];

export const DRIVER: Look = person('man', 1.02, BROWN, 'crop', sky, CHARCOAL, {
  collar: sky,
  towel: WHITE,
});

/**
 * The people at the stops, in the order of the road. The first one at every stop holds out an arm.
 */
// prettier-ignore
export const WAITING: readonly Look[] = [
  //     build    size  skin   haircut  shirt   legs      what is special
  person('man',   1.08, BROWN, 'crop',  WHITE,  DENIM),
  person('woman', 1,    LIGHT, 'long',  cobalt, KHAKI),
  person('man',   1.12, TAN,   'cap',   green,  CHARCOAL, { cap: cream }),

  person('woman', 1.02, TAN,   'tied',  yellow, NAVY),
  person('man',   1.1,  DARK,  'sweep', sky,    OLIVE,    { collar: sky }),

  person('man',   1.1,  TAN,   'crop',  cobalt, KHAKI,    { collar: WHITE }),
  person('woman', 1.03, BROWN, 'bob',   cream,  NAVY,     { skirt: true, lace: red, card: WHITE }),
  person('woman', 0.98, LIGHT, 'tied',  green,  CHARCOAL, { knot: true }),
];

/**
 * A small difference between people, from -1 to 1, so that nobody sits or stands quite like the
 * next one. For the same person and the same `trait` it is always the same.
 */
export function quirk(person: number, trait: number): number {
  return 2 * (Math.abs(Math.sin(person * 12.99 + trait * 78.23) * 437.58) % 1) - 1;
}
