import { CanvasTexture, SRGBColorSpace } from 'three';
import { ENAMEL } from './palette';

/** Paints on a canvas of `width` by `height` pixels. */
export type Painter = (g: CanvasRenderingContext2D, width: number, height: number) => void;

export const SIGN_FONT = '"Big Shoulders Display"';
export const SCRIPT_FONT = '"Sansita Swashed"';

/** A picture for a surface of `width` by `height` metres, with `density` pixels to the metre. */
export function paintedTexture(
  width: number,
  height: number,
  paint: Painter,
  density = 360,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  paint(canvas.getContext('2d')!, canvas.width, canvas.height);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

export interface LetteringOptions {
  readonly font?: string;
  readonly weight?: number;
  readonly align?: CanvasTextAlign;
  /** Squeezes or stretches the text to this many pixels, but never to more than 1.25 times its width. */
  readonly width?: number;
  readonly face?: string;
  /** A second enamel on the lower half of the letters. */
  readonly split?: string;
  /** The stacked shade that falls to the lower right; `null` for none. */
  readonly shade?: string | null;
  /** How far that shade reaches, as a share of the size. */
  readonly off?: number;
  /** The outline; `null` for none. */
  readonly line?: string | null;
  /** The thickness of the outline, as a share of the size. */
  readonly stroke?: number;
  /** A thin, hard highlight on the top left of every stroke. */
  readonly gloss?: boolean;
}

/** Sign-painted lettering, the way it is done on jeepneys. `x`, `y`: the middle of the text. */
export function drawLettering(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  {
    font = SCRIPT_FONT,
    weight = 900,
    align = 'center',
    width,
    face = ENAMEL.cream,
    split,
    shade = ENAMEL.red,
    off = 0.085,
    line = ENAMEL.ink,
    stroke = 0.09,
    gloss = true,
  }: LetteringOptions = {},
): void {
  g.font = `${weight} ${size}px ${font}, "Arial Black", sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const natural = g.measureText(text).width;

  g.save();
  g.translate(x, y);
  g.scale(width ? Math.min(width / natural, 1.25) : 1, 1);
  if (shade) {
    g.strokeStyle = g.fillStyle = shade;
    g.lineWidth = size * stroke;
    for (let i = 14; i > 0; i--) {
      const d = (size * off * i) / 14;
      g.strokeText(text, d, d);
    }
  }
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = size * stroke;
    g.strokeText(text, 0, 0);
  }
  g.fillStyle = face;
  g.fillText(text, 0, 0);
  if (split) {
    g.save();
    g.beginPath();
    g.rect(-natural, size * 0.06, natural * 2, size);
    g.clip();
    g.fillStyle = split;
    g.fillText(text, 0, 0);
    g.restore();
  }
  if (gloss) {
    addGloss(g, text, natural, size);
  }
  g.restore();
}

/** What is left of the letters in white when the same letters, a little to the lower right, are cut out. */
function addGloss(g: CanvasRenderingContext2D, text: string, natural: number, size: number): void {
  const canvas = document.createElement('canvas');
  canvas.width = natural + size;
  canvas.height = size * 2;

  const highlight = canvas.getContext('2d')!;
  highlight.font = g.font;
  highlight.textAlign = 'center';
  highlight.textBaseline = 'middle';
  highlight.fillStyle = '#fff';
  highlight.fillText(text, canvas.width / 2, size);
  highlight.globalCompositeOperation = 'destination-out';
  const d = size * 0.028;
  highlight.fillText(text, canvas.width / 2 + d, size + d);

  g.drawImage(canvas, -canvas.width / 2, -size);
}
