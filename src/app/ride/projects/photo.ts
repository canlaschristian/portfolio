import type { CanvasTexture } from 'three';
import { behindGlass } from './screens';

/**
 * Puts a picture from `public/` on a screen as soon as it is there. Nothing waits for it: until
 * then the screen is dark, and it stays dark if the picture never comes.
 */
export async function showPhoto(texture: CanvasTexture, file: string): Promise<void> {
  const photo = new Image();
  photo.src = file;
  try {
    await photo.decode();
  } catch {
    return;
  }
  const canvas = texture.image as HTMLCanvasElement;
  const paint = behindGlass((g, width, height) => g.drawImage(photo, 0, 0, width, height));
  paint(canvas.getContext('2d')!, canvas.width, canvas.height);
  texture.needsUpdate = true;
}
