import { isSmallScreen } from './small-screen';

/** It judges a device by so many frames in a row. */
const FRAMES = 12;
/** A ride with more milliseconds than this from one frame to the next is not smooth. */
const TOO_SLOW = 27;
/** A longer gap than this counts as this much: the visitor may have looked at another tab. */
const LONGEST = 50;

/** The picture gets coarser by this much at a time. */
const STEP = 0.25;
/** A picture that is not sharper than this is left as it is. */
const COARSE = 1.25;

export interface Sharpness {
  /**
   * How many pixels are drawn for one pixel of the page, along its width and along its height. It
   * may change at any time, and also when the window moves to another screen.
   */
  ratio(): number;
  /** To be called when the drawing starts again after a pause, which is not a slow frame. */
  rested(): void;
  /** To be called for every frame, with the milliseconds since the one before. */
  watch(gap: number): void;
}

/**
 * The sharpness of the picture. When a device cannot keep up, it goes down a little at a time until
 * the ride runs smoothly.
 */
export function sharpness(): Sharpness {
  /** A finer picture than this would cost time, and nobody would see it. */
  let finest = isSmallScreen() ? 1.75 : 2;
  /** The frames so far, and the milliseconds from the first one to the last. */
  let frames = 0;
  let time = 0;

  const ratio = () => Math.min(devicePixelRatio || 1, finest);

  const rested = () => {
    frames = 0;
    time = 0;
  };

  const watch = (gap: number) => {
    // The first frame only starts the clock.
    if (frames > 0) {
      time += Math.min(gap, LONGEST);
    }
    frames++;
    if (frames <= FRAMES) {
      return;
    }
    if (time / FRAMES > TOO_SLOW && ratio() > COARSE) {
      finest = ratio() - STEP;
    }
    rested();
  };

  return { ratio, rested, watch };
}
