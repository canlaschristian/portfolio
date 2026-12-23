import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

/*
 * The diamonds that are pressed into the steel of the sides and the back: soft pillows with a
 * narrow crease between them.
 */

/** How many of them there are to a metre. */
export const DIAMONDS_PER_METRE = 8;

/** The pattern is drawn once, on a square of this many pixels, and then repeated. */
const SIZE = 128;

/** The same relief, drawn for three uses. */
export interface Quilt {
  /** Which way the steel faces at every point. The light reads this. */
  readonly normal: CanvasTexture;
  /** The steel itself, darker in the creases. */
  readonly tone: CanvasTexture;
  /** Light and shadow, for the paint that lies on the steel. */
  readonly shade: HTMLCanvasElement;
}

type Pixel = readonly [red: number, green: number, blue: number, strength: number];

/**
 * Gives a pixel its colour. `height`: from 0 in a crease to 1 on top of a pillow;
 * `slopeX`, `slopeY`: how much it rises there, to the right and down the picture.
 */
type PixelPainter = (height: number, slopeX: number, slopeY: number) => Pixel;

export function pressedQuilt(): Quilt {
  const heights = pressDiamonds();

  const normal = repeating(
    picture(heights, (_height, slopeX, slopeY) => {
      const { x, y, z } = new Vector3(-slopeX * 5, slopeY * 5, 1).normalize();
      return [x * 127 + 128, y * 127 + 128, z * 127 + 128, 255];
    }),
  );

  const tone = repeating(
    picture(heights, (height) => {
      const grey = 255 * (0.6 + 0.4 * Math.min(1, height * 5));
      return [grey, grey, grey, 255];
    }),
  );
  tone.colorSpace = SRGBColorSpace;

  const shade = picture(heights, (height, _slopeX, slopeY) => {
    // Lit from above, and dark in the creases.
    const light = slopeY * 1.9 - 0.16 * Math.max(0, 1 - height * 5);
    return light > 0
      ? [255, 255, 255, 255 * Math.min(0.3, light)]
      : [6, 8, 40, 255 * Math.min(0.45, -light * 1.25)];
  });

  return { normal, tone, shade };
}

/** The height of the relief at every pixel, row by row. */
function pressDiamonds(): Float32Array {
  const heights = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = (x + 0.5) / SIZE;
      const v = (y + 0.5) / SIZE;
      heights[y * SIZE + x] = pillow((u + v) % 1) * pillow((u - v + 1) % 1);
    }
  }
  return heights;
}

/** The rise and fall across one pillow, for `t` from 0 to 1. */
function pillow(t: number): number {
  return 1 - Math.abs(2 * t - 1) ** 2.2;
}

function picture(heights: Float32Array, paint: PixelPainter): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  const image = g.createImageData(SIZE, SIZE);

  // Beyond one edge the pattern goes on at the opposite one.
  const at = (x: number, y: number) => heights[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const slopeX = at(x + 1, y) - at(x - 1, y);
      const slopeY = at(x, y + 1) - at(x, y - 1);
      image.data.set(paint(at(x, y), slopeX, slopeY), (y * SIZE + x) * 4);
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

function repeating(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
