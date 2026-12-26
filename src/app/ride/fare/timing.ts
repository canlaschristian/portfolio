import { clamp, lerp, smoothstep } from '../maths';
import type { Frame } from '../types';

/*
 * When the fare is where. Its way through the cabin is counted in steps: 0 is with the passenger who
 * pays, 1 to 4 with those who pass it on, 5 with the driver, and 6 in the tray.
 */

/** `go`: how far the coin has come. `back`: how far the change has come on the same way home. */
export type FareProgress = Pick<Frame, 'go' | 'back'>;

/** `d1`: how far through the section What I do, from 0 to 1. */
export function fareAt(d1: number): FareProgress {
  const toDriver = 5 * steady((d1 - 0.05) / 0.41);
  const intoTray = smoothstep(0.5, 0.555, d1);
  const outOfTray = smoothstep(0.565, 0.62, d1);
  const home = 5 * steady((d1 - 0.63) / 0.33);
  return { go: toDriver + intoTray, back: outOfTray + home };
}

/** From 0 to 1 at nearly one speed, but soft at both ends. */
function steady(v: number): number {
  return lerp(clamp(v), smoothstep(0, 1, v), 0.4);
}

/** The step where the coin is now, or the change once that is on its way. */
export function stepOf({ go, back }: FareProgress): number {
  return back > 0 ? 6 - back : go;
}

/** Which of the three labels the fare is at. */
export function currentLabel(fare: FareProgress): number {
  const step = stepOf(fare);
  if (step < 1.5) {
    return 0;
  }
  return step < 4.3 ? 1 : 2;
}

/**
 * How clearly each label shows, from 0 to 1: one at a time on the way out, all three on the way back.
 * They come with the picture, but leave as soon as the page does.
 */
export function labelStrengths({
  x0,
  x1,
  d1,
  go,
  ground,
}: Pick<Frame, 'x0' | 'x1' | 'd1' | 'go' | 'ground'>) {
  const section =
    smoothstep(0.92, 1, Math.min(x0, ground[0])) *
    (1 - smoothstep(0, 0.12, Math.max(x1, ground[1])));
  const all = smoothstep(0.7, 0.82, d1);
  const second = smoothstep(1.3, 1.8, go);
  const third = smoothstep(4.1, 4.5, go);
  const alone = [1 - second, second * (1 - third), third];
  return alone.map((strength) => section * Math.max(all, strength));
}
