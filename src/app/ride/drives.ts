import { clamp, lerp, smoothstep } from './maths';
import { STOP } from './opening';

/** The last half metre on to its mark at the last stop: how many metres, and how long they take. */
const HALT = { metres: 0.55, milliseconds: 800 };

/** How long the bar of light takes that runs along the steel. */
const SWEEP = 1400;

/** How long the jeepney flashes its headlights to say hello. */
const HELLO = 640;

/**
 * The opening goes on by this much in one frame at the most, in milliseconds: it does not skip what
 * the visitor could not see while the browser was busy. But it falls behind by no more than `LAG`
 * altogether. So a computer that is slow all the time shows fewer pictures, not a slower film.
 */
const LONGEST = 50;
const LAG = 600;

/** How many times faster the opening gets when the visitor wants to go on. */
const HURRY = 5;

/** What the jeepney does by itself, not because somebody scrolls, and what its lights do then. */
export class Drives {
  private time: number | null = null;
  private pace = 1;
  /** How much further the opening may still fall behind, in milliseconds. */
  private lag = LAG;
  /** Whether it rolls on to its mark, and since when: the clock starts with the first frame. */
  private isRolling = false;
  private rollsSince: number | null = null;
  private metres = 0;
  private sweepAt = Infinity;
  private helloAt = -Infinity;

  /** How far the opening is, in milliseconds, or `null` when there is none; see `opening.ts`. */
  get opening(): number | null {
    return this.time;
  }

  /** Metres still to go to the mark at the last stop; 0 when it stands there. */
  get left(): number {
    return this.metres;
  }

  /** The loading screen turns into the first screen. */
  open(): void {
    this.time = 0;
    this.pace = 1;
    this.lag = LAG;
  }

  /** The visitor wants to go on: the opening makes haste, but nothing jumps. */
  hurry(): void {
    this.pace = HURRY;
  }

  /** There is no opening any more, wherever it was. */
  skipOpening(): void {
    this.time = null;
  }

  /** At the last stop it rolls on to its mark. */
  halt(): void {
    this.isRolling = true;
    this.rollsSince = null;
    this.metres = HALT.metres;
  }

  /** The live jeepney takes the place of its picture. */
  greet(now: number): void {
    this.helloAt = now + 150;
    this.sweepAt = now + 500;
  }

  /** It stands on its mark. */
  stop(): void {
    this.skipOpening();
    this.isRolling = false;
    this.metres = 0;
  }

  /** Moves on to the time `now`. `gap`: how long ago the last frame was. Both in milliseconds. */
  step(now: number, gap: number): void {
    if (this.time !== null) {
      const lost = clamp(gap - LONGEST, 0, this.lag);
      this.lag -= lost;
      this.time += (gap - lost) * this.pace;
      if (this.time >= STOP) {
        this.stop();
        this.helloAt = now;
      }
    }
    if (this.isRolling) {
      this.rollsSince ??= now;
      const k = clamp((now - this.rollsSince) / HALT.milliseconds);
      this.metres = HALT.metres * (1 - k) ** 2;
      if (k >= 1) {
        this.stop();
      }
    }
  }

  /** Whether there is something to be seen that does not depend on scrolling. */
  isBusy(now: number): boolean {
    const isSweeping = now > this.sweepAt - 1500 && now < this.sweepAt + SWEEP;
    const isSayingHello = now < this.helloAt + HELLO;
    return this.time !== null || this.isRolling || isSweeping || isSayingHello;
  }

  /**
   * One bar of light runs along the steel, once: metres from the middle of the jeepney, or -99 while
   * there is none.
   */
  sweep(now: number): number {
    const k = (now - this.sweepAt) / SWEEP;
    return k > 0 && k < 1 ? lerp(-12, 1, k) : -99;
  }

  /** How bright the headlights are, 0 to 1: they say hello with two flashes. */
  headlights(now: number): number {
    const t = now - this.helloAt;
    const first = smoothstep(0, 60, t) * (1 - smoothstep(180, 270, t));
    const second = smoothstep(330, 390, t) * (1 - smoothstep(550, HELLO, t));
    return first + second;
  }
}
