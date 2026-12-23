import type { CanvasTexture } from 'three';
import { Painter, paintedTexture } from '../painting';

/*
 * Everything that is painted on the load lies side by side on one canvas, the sheet. With only one
 * picture, the graphics card can draw the whole load in one go. (Others call this a texture atlas.)
 */

/** Something that is painted on the load: one side of a piece, or the pattern of a small part. */
export interface Surface {
  /** Its size in metres. */
  readonly width: number;
  readonly height: number;
  readonly paint: Painter;
}

export interface Sheet {
  /**
   * Where a point of a surface lies on the sheet. `u` runs from the left of the surface to its right
   * and `v` from its bottom to its top, both from 0 to 1. The answer is counted in the same way, but
   * across the whole sheet.
   */
  at(surface: Surface, u: number, v: number): readonly [u: number, v: number];
  /** Paints all the surfaces. */
  paint(): CanvasTexture;
}

/** How many pixels of the sheet make a metre. */
export const METRE = 500;

/** How wide the sheet is, and how much room there is round every surface, in pixels. */
const SHEET_WIDTH = 1024;
const GAP = 6;

/** Where a surface lies, in pixels from the top left corner of the sheet. */
interface Place {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Gives every surface its place, in rows: the tallest first, each in the first row with room for it. */
export function layOut(surfaces: readonly Surface[]): Sheet {
  const places = new Map<Surface, Place>();
  /** `x` is where the next surface of that row goes. */
  const rows: { x: number; readonly y: number }[] = [];
  let bottom = GAP;

  for (const surface of [...surfaces].sort((a, b) => b.height - a.height)) {
    const width = Math.round(surface.width * METRE);
    const height = Math.round(surface.height * METRE);
    let row = rows.find(({ x }) => x + width + GAP <= SHEET_WIDTH);
    if (!row) {
      row = { x: GAP, y: bottom };
      rows.push(row);
      bottom += height + GAP * 2;
    }
    places.set(surface, { x: row.x, y: row.y, width, height });
    row.x += width + GAP * 2;
  }

  const sheetHeight = Math.ceil(bottom / 4) * 4;
  return {
    at(surface, u, v) {
      const place = places.get(surface);
      if (!place) {
        throw new Error('A surface is not on the sheet. Add it to the `surfaces` of its piece.');
      }
      return [
        (place.x + u * place.width) / SHEET_WIDTH,
        1 - (place.y + (1 - v) * place.height) / sheetHeight,
      ];
    },
    paint: () => paintedTexture(SHEET_WIDTH, sheetHeight, (g) => paintAll(g, places), 1),
  };
}

function paintAll(g: CanvasRenderingContext2D, places: ReadonlyMap<Surface, Place>): void {
  for (const [surface, { x, y, width, height }] of places) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    surface.paint(canvas.getContext('2d')!, width, height);

    // First a little larger, so that no neighbour shines through when the load is far away.
    g.drawImage(canvas, x - GAP / 2, y - GAP / 2, width + GAP, height + GAP);
    g.drawImage(canvas, x, y);
  }
}
