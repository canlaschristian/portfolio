/** The colours of the ride, chosen to go with the ground colours in `src/styles`. */
export const PALETTE = {
  teal: '#0b6e75',
  mango: '#ffb71b',
  pink: '#ff9fc2',
  sky: '#8fd3f0',
  coral: '#f2492b',
  cobalt: '#1b3fb5',
  cream: '#fff4d6',
  ink: '#14131a',
  green: '#0c7a43',
  red: '#d3221c',
  yellow: '#ffc21f',
} as const;

export type PaletteColour = keyof typeof PALETTE;

/** The enamels that the jeepney is painted with. */
export const ENAMEL = {
  cobalt: '#1b3fb5',
  cream: '#fff0d2',
  red: '#e3331f',
  yellow: '#ffc21f',
  ink: '#14131a',
} as const;
