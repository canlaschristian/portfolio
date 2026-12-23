/**
 * Every word that is painted on the jeepney. Change them here.
 *
 * A sign painter makes a word fit its board, and so does this one: longer words are squeezed, and
 * shorter ones stretched a little. Only `plate` and `route.via` keep their natural width, so these
 * two have to be short.
 */
export const WORDING = {
  /** The board over the windscreen. */
  visor: 'Christian',
  /** The board over the rear door. */
  rear: 'Canlas',
  /** The badge on the grille. */
  badge: 'CANLAS',

  /** The route board behind the windscreen: from where to where, and by which way. */
  route: { ends: 'FRONT END – DATABASE', via: 'via API' },

  /**
   * The stops on the yellow band under the roof, on both sides. There is room for four, with about
   * ten letters each.
   */
  stops: ['ANGULAR', 'IONIC', 'ASP.NET', 'SQL SERVER'],

  /** The name on both sides, beside the front door. */
  side: 'Metro Manila',

  /** Both number plates. */
  plate: 'GMT +8',

  /**
   * One word on each side of the rear door. A private jeepney has to say NOT FOR HIRE: this one
   * says the opposite.
   */
  hire: { left: 'FOR', right: 'HIRE' },

  /**
   * The mud flaps. "Katas ng Saudi", the fruit of Saudi, is what a jeepney says when work abroad
   * has paid for it.
   */
  mudFlap: { small: 'KATAS NG', large: '.NET' },

  /** The operator's name, the place and the number of seats, by the front door as the rules ask. */
  operator: ['OPERATOR: C. CANLAS', 'METRO MANILA – SEATS 16'],
} as const;
