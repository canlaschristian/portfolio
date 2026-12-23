import { clamp, smoothstep } from '../maths';

/* How a piece of the load comes down. */

/** When it touches the deck, and when its ropes are on: 0 is where it appears, 1 where it lies still. */
const LANDS = 0.6;
const TIED = 0.9;

/** It lies still this long before the stop, as a share of the section's scroll. */
const REST = 0.003;

/**
 * How far a piece has come down, from 0 to 1. `scroll`: how far through the section, `stop`: where
 * the jeepney stands at its stop, and `from`: how long before that the piece starts to fall.
 */
export function progress(scroll: number, stop: number, from: number): number {
  return clamp((scroll - stop + from) / (from - REST));
}

export interface Landing {
  /** Metres above the deck. */
  readonly height: number;
  /** It comes down crooked, 1, and is straight when it lands, 0. */
  readonly tilt: number;
  /** It grows out of nothing, up to 1. */
  readonly size: number;
  /** Whether its ropes are on. */
  readonly tied: boolean;
  /** How far it pushes the springs of the jeepney down. Below 0 they push back. */
  readonly push: number;
}

/** Everything about the moment `k` of a landing. */
export function landingAt(k: number): Landing {
  return {
    height: heightAt(k),
    tilt: 1 - smoothstep(0, LANDS, k),
    size: smoothstep(0, 0.3, k),
    tied: k >= TIED,
    push: pushAt(k),
  };
}

/** A free fall, then a small bounce and a smaller one. */
function heightAt(k: number): number {
  if (k < LANDS) {
    return 1 - (k / LANDS) ** 2;
  }
  return 0.05 * hop(LANDS, 0.87, k) + 0.008 * hop(0.87, 0.98, k);
}

/** A hop from one moment to another: 1 in the middle, 0 before and after. */
function hop(from: number, to: number, k: number): number {
  return k > from && k < to ? (4 * (k - from) * (to - k)) / (to - from) ** 2 : 0;
}

/** One whole wave that dies away: once down, and a little up again. */
function pushAt(k: number): number {
  const u = clamp((k - LANDS) / (1 - LANDS));
  return Math.sin(u * 6.2832) * Math.exp(-2 * u) * (1 - u);
}
