import type { ColorRepresentation } from 'three';
import type { Build } from './body';

/* Who somebody is and what they wear. The people themselves are in `cast.ts`. */

/**
 * What can have a colour of its own, and how rough it is: 0 shines like a mirror, 1 is dull like
 * chalk. `arms` is the skin of the arms, `soles` are those of the shoes, and `card` is an office ID
 * on a `lace`.
 */
export const ROUGHNESS = {
  skin: 0.62,
  arms: 0.7,
  hair: 0.5,
  bun: 0.5,
  tail: 0.5,
  top: 0.92,
  legs: 0.92,
  shoes: 0.7,
  soles: 0.8,
  collar: 0.92,
  lace: 0.8,
  card: 0.5,
  towel: 0.95,
  bag: 0.85,
  pocket: 0.85,
  phone: 0.25,
  cap: 0.85,
} as const;

/** A slot for a colour. */
export type Slot = keyof typeof ROUGHNESS;

/** In the order in which they stand in the table; see `table.ts`. */
export const SLOTS = Object.keys(ROUGHNESS) as Slot[]; // `Object.keys` only promises strings.

export const HAIRCUTS = ['crop', 'sweep', 'long', 'bob', 'tied', 'cap'] as const;
export type Haircut = (typeof HAIRCUTS)[number];

/**
 * The shapes that people are put together from; `wardrobe/` makes them. `man` and `woman` are upper
 * bodies in a shirt, and `belongings` has everything that only some people carry. They are drawn in
 * this order.
 */
export const GARMENTS = ['man', 'woman', 'trousers', 'skirt', 'belongings', ...HAIRCUTS] as const;
export type Garment = (typeof GARMENTS)[number];

/** What the hands do in a seat when there is nothing else to do. */
export type Rest = 'lap' | 'clasp' | 'phone' | 'hug';

export interface Look {
  readonly build: Build;
  /** How tall they are, compared with the person that everything is modelled on. */
  readonly size: number;
  readonly wears: readonly Garment[];
  /**
   * Whatever has no colour is not drawn. So a shape can have parts that only some people show, such
   * as the bag, the phone and the collar in `belongings`.
   */
  readonly colours: Readonly<Partial<Record<Slot, ColorRepresentation>>>;
  readonly rest: Rest;
  /** Whether they hold on to the rail by the door. */
  readonly grip: boolean;
}
