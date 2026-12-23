import { clamp, lerp, smoothstep } from './maths';
import { ARRIVE } from './route';

/** A drive that the jeepney makes by itself, not because somebody scrolls. */
interface Drive {
  /** How far away it starts, in metres. */
  readonly from: number;
  readonly milliseconds: number;
  /** How gently it stops. */
  readonly easing: number;
}

/** Out of the distance on to the first screen. */
const ARRIVAL: Drive = { from: ARRIVE, milliseconds: 2400, easing: 2 };

/** The last half metre on to its mark at the last stop. */
const HALT: Drive = { from: 0.55, milliseconds: 800, easing: 2 };

/** How long the bar of light takes that runs along the steel. */
const SWEEP = 1400;

/** The drives of the jeepney, and what its lights do on them. */
export class Drives {
  private drive: Drive | null = null;
  /** The clock starts with the first frame that is really drawn. */
  private startedAt: number | null = null;
  private sweepAt = Infinity;
  private metAt = -Infinity;

  /** Metres still to go; 0 when it stands on its mark. */
  left = 0;

  arrive(): void {
    this.start(ARRIVAL);
  }

  halt(): void {
    this.start(HALT);
  }

  /** The live jeepney takes the place of its picture: it flashes its headlights instead of driving in. */
  greet(now: number): void {
    this.metAt = now;
    this.sweepAt = now + 500;
  }

  stop(): void {
    this.drive = null;
    this.left = 0;
  }

  /** Moves on to the time `now`. */
  step(now: number): void {
    const { drive } = this;
    if (!drive) {
      return;
    }
    if (this.startedAt === null) {
      this.startedAt = now;
      if (drive === ARRIVAL) {
        this.sweepAt = now + 1750;
      }
    }
    const k = clamp((now - this.startedAt) / drive.milliseconds);
    this.left = drive.from * (1 - k) ** drive.easing;
    if (k >= 1) {
      this.stop();
    }
  }

  /** Whether there is something to be seen that does not depend on scrolling. */
  isBusy(now: number): boolean {
    const isSweeping = now > this.sweepAt - 1500 && now < this.sweepAt + SWEEP;
    return this.drive !== null || isSweeping;
  }

  /**
   * As it stops, one bar of light runs along the steel, once: metres from the middle of the
   * jeepney, or -99 while there is none.
   */
  sweep(now: number): number {
    const k = (now - this.sweepAt) / SWEEP;
    return k > 0 && k < 1 ? lerp(-12, 1, k) : -99;
  }

  /** How bright the headlights are: on the way in they shine from afar, then flash twice. */
  headlights(now: number): number {
    const { left } = this;
    if (left > 0) {
      const afar = smoothstep(13, 24, left);
      const first = smoothstep(7.6, 7, left) * (1 - smoothstep(6.4, 5.9, left));
      const second = smoothstep(5.3, 4.8, left) * (1 - smoothstep(4.2, 3.7, left));
      return afar + first + second;
    }
    const t = now - this.metAt;
    const first = smoothstep(150, 210, t) * (1 - smoothstep(330, 420, t));
    const second = smoothstep(480, 540, t) * (1 - smoothstep(700, 790, t));
    return first + second;
  }

  private start(drive: Drive): void {
    this.drive = drive;
    this.startedAt = null;
    this.left = drive.from;
  }
}
