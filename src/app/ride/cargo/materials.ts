import type { Painter } from '../painting';
import type { Surface } from './sheet';

/* What the pieces have in common: their colours, the brushes they are painted with, and small parts. */

/** Two more digits after a colour say how opaque it is: `ff` is solid. */
export const TONES = {
  straw: '#e0b062',
  darkStraw: '#c58f41',
  jute: '#e3c791',
  cardboard: '#cf9f64',
  pine: '#e2b577',
  leather: '#a65a26',
  brass: '#efbb4c',
  teal: '#12808a',
  shade: '#2b1608',
} as const;

/** Paints the whole surface. */
export function fill(g: CanvasRenderingContext2D, colour: string | CanvasGradient): void {
  g.fillStyle = colour;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}

export function disc(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colour: string,
): void {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, radius, 0, 2 * Math.PI);
  g.fill();
}

export function line(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

/**
 * Darkens a surface towards its edges, as things are where they turn away or stand on something.
 * `top`, `side` and `bottom` say how dark, from 0 to 1.
 */
export function soften(
  g: CanvasRenderingContext2D,
  { top = 0, side = 0, bottom = 0 }: { top?: number; side?: number; bottom?: number },
): void {
  const { width, height } = g.canvas;
  const reach = Math.min(width, height) * 0.16;

  /** From the edge, at `x0` and `y0`, to where the surface keeps its colour. */
  const darken = (strength: number, x0: number, y0: number, x1: number, y1: number) => {
    const shade = g.createLinearGradient(x0, y0, x1, y1);
    shade.addColorStop(0, `rgba(43, 22, 8, ${strength})`);
    shade.addColorStop(1, 'rgba(43, 22, 8, 0)');
    fill(g, shade);
  };
  darken(top, 0, 0, 0, reach);
  darken(side, 0, 0, reach, 0);
  darken(side, width, 0, width - reach, 0);
  darken(bottom, 0, height, 0, height - reach * 1.6);
}

/** The colour of the strip that lies on top in column `i` and row `j` of something woven. */
export type Pattern = (i: number, j: number) => string;

export const plainStraw: Pattern = (i, j) => ((i + j) % 2 ? TONES.straw : TONES.darkStraw);

/** Weaves strips of palm leaf, over one and under one. */
export function weave(
  g: CanvasRenderingContext2D,
  columns: number,
  rows: number,
  pattern: Pattern,
): void {
  const width = g.canvas.width / columns;
  const height = g.canvas.height / rows;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const x = i * width;
      const y = j * height;
      /** From one side of this square to the other. `from`, `size`: where, and how thick, 0 to 1. */
      const band = (colour: string, level: boolean, from: number, size: number) => {
        g.fillStyle = colour;
        if (level) {
          g.fillRect(x, y + height * from, width, height * size);
        } else {
          g.fillRect(x + width * from, y, width * size, height);
        }
      };

      g.fillStyle = pattern(i, j);
      g.fillRect(x, y, width + 1, height + 1);
      /** Whether the strip on top runs along the row. If not, it runs down the column. */
      const level = (i + j) % 2 === 0;
      // Light on one edge of the strip, shade on the other.
      band('#ffffff2e', level, 0.16, 0.26);
      band(`${TONES.shade}4a`, level, 0.84, 0.16);
      // Dark at both ends, where it goes under its neighbours.
      band(`${TONES.shade}38`, !level, 0, 0.16);
      band(`${TONES.shade}38`, !level, 0.84, 0.16);
    }
  }
}

/** One turn of a twisted cord. A rope shows it again and again. */
function cord(colour: string, groove: string, thickness: number): Surface {
  const paint: Painter = (g, width, height) => {
    fill(g, colour);
    g.strokeStyle = groove;
    g.lineWidth = width * thickness;
    for (const x of [-1, 0, 1]) {
      line(g, x * width, 0, (x + 1) * width, height);
    }
  };
  return { width: 0.064, height: 0.064, paint };
}

/** One flat colour, for parts that are too small to show more. */
function plain(colour: string): Surface {
  return { width: 0.04, height: 0.04, paint: (g) => fill(g, colour) };
}

/** A narrow upright board with three nails. */
const paintPost: Painter = (g, width, height) => {
  fill(g, '#b98040');
  g.fillStyle = '#fff0c840';
  g.fillRect(0, 0, width * 0.2, height);
  for (const y of [0.08, 0.5, 0.92]) {
    disc(g, width / 2, height * y, width * 0.11, '#4a4e5a');
  }
};

export const POST: Surface = { width: 0.06, height: 0.31, paint: paintPost };
export const ROPE = cord(TONES.jute, '#8f6a37', 0.12);
/** Red and white string. */
export const TWINE = cord('#d8332a', '#ffe3d0', 0.14);
export const BRASS = plain(TONES.brass);
export const DARK = plain('#2a1a10');
export const LEATHER = plain(TONES.leather);

/** The surfaces that every piece can use. */
export const SHARED: readonly Surface[] = [POST, ROPE, TWINE, BRASS, DARK, LEATHER];
