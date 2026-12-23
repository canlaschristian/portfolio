import { CanvasTexture, SRGBColorSpace } from 'three';

/*
 * Light and shade that are only painted over the scene: a halo round a lamp, the glow of a bulb, a
 * pool of light on the ground. Real lamps would cost much more time. Most of it is drawn with
 * `AdditiveBlending`, which adds its colour to what is there already, just as light does.
 */

/** Options for all of it: it hides nothing behind it, and its colours are shown as they are. */
export const OVERLAY = { transparent: true, depthWrite: false, toneMapped: false } as const;

/**
 * A picture of a soft round glow, `size` pixels wide. `colours`: each colour, and where it is
 * reached on the way from the middle (0) to the edge (1).
 */
export function glow(
  size: number,
  colours: readonly (readonly [at: number, colour: string])[],
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d')!;
  const middle = size / 2;
  const gradient = g.createRadialGradient(middle, middle, 0, middle, middle, middle);
  for (const [at, colour] of colours) {
    gradient.addColorStop(at, colour);
  }
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);

  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  return picture;
}
