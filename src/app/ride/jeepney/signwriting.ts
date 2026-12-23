import { LetteringOptions, SIGN_FONT } from '../painting';

/* What a sign painter does again and again, for the boards and for the sides of the jeepney. */

/** Narrow letters in one colour: no shade, no outline, no highlight. */
export const PLAIN: LetteringOptions = { font: SIGN_FONT, shade: null, line: null, gloss: false };

export function fillBoard(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  colour: string,
): void {
  g.fillStyle = colour;
  g.fillRect(0, 0, width, height);
}

/** A line along the edge of a board. `inset`, `thickness`: as shares of the height of the board. */
export function paintEdge(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  colour: string,
  inset: number,
  thickness: number,
): void {
  g.strokeStyle = colour;
  g.lineWidth = height * thickness;
  const gap = height * inset;
  g.strokeRect(gap, gap, width - 2 * gap, height - 2 * gap);
}

export function paintStar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colour: string,
): void {
  g.fillStyle = colour;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? radius * 0.45 : radius;
    g.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  g.fill();
}
