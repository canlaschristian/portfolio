import {
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';
import { REDUCED_MOTION } from '../../shared/media';

/** Distance between neighbouring dots, in CSS pixels. */
const GAP = 26;
/** Resting dots shimmer between these four opacities. */
const SHIMMER = [0.05, 0.08, 0.11, 0.15];
/** How far the glow around the pointer reaches. */
const GLOW_RADIUS = 170;
/** A click sends out a ring this wide, travelling this fast (pixels per ms), for this long. */
const RIPPLE_WIDTH = 24;
const RIPPLE_SPEED = 0.5;
const RIPPLE_MS = 1700;
/** One ring crosses the grid as the page arrives: this long after it starts, from this spot. */
const ARRIVAL_MS = 700;
const ARRIVAL_X = 0.72;
const ARRIVAL_Y = 0.46;
/** A dot lit more weakly than this is drawn as a resting dot. */
const LIT_THRESHOLD = 0.03;
/** How long the window must stop resizing before the grid is measured again. */
const RESIZE_SETTLE_MS = 150;

interface Ripple {
  readonly x: number;
  readonly y: number;
  /** When it was clicked, on the same clock as animation frame timestamps. */
  readonly start: number;
}

/** Dot centres for an area, as a flat list: x0, y0, x1, y1, … */
export function gridPoints(width: number, height: number, gap: number): number[] {
  const points: number[] = [];
  for (let y = gap / 2; y < height; y += gap) {
    for (let x = gap / 2; x < width; x += gap) {
      points.push(x, y);
    }
  }
  return points;
}

/**
 * The hero's background: a grid of faint dots that shimmer, glow in the accent colour
 * around the pointer and ripple outwards from a click.
 *
 * Put it on a canvas. It covers, and listens to the pointer on, the canvas's parent.
 */
@Directive({
  selector: 'canvas[appDotGrid]',
})
export class DotGrid {
  /**
   * Set to false to stop animating: while the canvas is scrolled out of view, or while
   * the visitor has paused motion. The grid then rests as plain dots.
   */
  readonly running = input(true);

  private readonly canvas = inject<ElementRef<HTMLCanvasElement>>(ElementRef).nativeElement;
  private readonly view = inject(DOCUMENT).defaultView!;
  private readonly reducedMotion = inject(REDUCED_MOTION);
  private readonly destroyRef = inject(DestroyRef);

  private context: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private points: number[] = [];

  private pointerX = 0;
  private pointerY = 0;
  /** Centre of the glow, which trails a little behind the pointer. */
  private glowX = 0;
  private glowY = 0;
  /** Glow strength from 0 to 1. It eases towards its target: 1 while the pointer is over the area. */
  private glow = 0;
  private glowTarget = 0;
  private ripples: Ripple[] = [];
  /** Id of the queued animation frame, or 0 while nothing is queued. */
  private frame = 0;
  /** The accent colour as "r,g,b", read from the page's `--accent-rgb`. */
  private accent = '198,244,50';

  constructor() {
    afterNextRender(() => this.start());
    afterRenderEffect(() => {
      if (this.running()) {
        this.animate();
      } else {
        this.rest();
      }
    });
  }

  private start(): void {
    const area = this.canvas.parentElement!;
    this.context = this.canvas.getContext('2d');
    if (!this.context) {
      return;
    }

    const accent = this.view.getComputedStyle(this.canvas).getPropertyValue('--accent-rgb');
    if (accent.trim()) {
      this.accent = accent.trim().replace(/\s+/g, ',');
    }

    this.measure();
    let settling: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(settling);
      settling = setTimeout(() => {
        this.measure();
        if (this.reducedMotion) {
          this.draw(performance.now());
        }
      }, RESIZE_SETTLE_MS);
    };
    this.view.addEventListener('resize', onResize);
    this.destroyRef.onDestroy(() => {
      this.view.removeEventListener('resize', onResize);
      clearTimeout(settling);
      cancelAnimationFrame(this.frame);
    });

    if (this.reducedMotion) {
      // One still frame, and nothing follows the pointer.
      this.draw(performance.now());
      return;
    }

    const position = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    area.addEventListener('pointermove', (event) => {
      const { x, y } = position(event);
      this.pointerX = x;
      this.pointerY = y;
      if (this.glow < 0.02) {
        // The glow had faded out: bring it back under the pointer instead of sliding it over.
        this.glowX = x;
        this.glowY = y;
      }
      this.glowTarget = 1;
    });
    area.addEventListener('pointerleave', () => (this.glowTarget = 0));
    area.addEventListener('pointerdown', (event) => {
      this.ripples.push({ ...position(event), start: performance.now() });
    });

    const arrival = setTimeout(() => {
      if (this.running()) {
        this.ripples.push({
          x: this.width * ARRIVAL_X,
          y: this.height * ARRIVAL_Y,
          start: performance.now(),
        });
      }
    }, ARRIVAL_MS);
    this.destroyRef.onDestroy(() => clearTimeout(arrival));

    this.animate();
  }

  /** Sizes the canvas to its parent, sharp on high-density screens, and lays out the dots. */
  private measure(): void {
    const area = this.canvas.parentElement!;
    // Beyond 2x the extra pixels cost more than they show.
    const density = Math.min(2, this.view.devicePixelRatio || 1);

    this.width = area.clientWidth;
    this.height = area.clientHeight;
    this.canvas.width = Math.round(this.width * density);
    this.canvas.height = Math.round(this.height * density);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.context!.setTransform(density, 0, 0, density, 0, 0);
    this.points = gridPoints(this.width, this.height, GAP);
  }

  /** Queues the next frame, unless one is queued already or the grid should stay still. */
  private animate(): void {
    if (this.context && !this.frame && !this.reducedMotion) {
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  /** Stops, and leaves one still frame of plain dots: no glow, no ripples. */
  private rest(): void {
    if (!this.context || this.reducedMotion) {
      return;
    }
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.glow = 0;
    this.glowTarget = 0;
    this.ripples = [];
    this.draw(performance.now());
  }

  private readonly draw = (time: number): void => {
    const context = this.context!;

    this.glowX += (this.pointerX - this.glowX) * 0.14;
    this.glowY += (this.pointerY - this.glowY) * 0.14;
    this.glow += (this.glowTarget - this.glow) * 0.08;
    this.ripples = this.ripples.filter((ripple) => time - ripple.start < RIPPLE_MS);

    context.clearRect(0, 0, this.width, this.height);
    // Resting dots are batched into one path per opacity; lit dots are drawn one by one after.
    const resting = SHIMMER.map(() => new Path2D());
    const lit: number[] = []; // per dot: x, y, strength, then distance and offset from the glow

    for (let i = 0; i < this.points.length; i += 2) {
      const x = this.points[i];
      const y = this.points[i + 1];
      const dx = x - this.glowX;
      const dy = y - this.glowY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      let strength = distance < GLOW_RADIUS ? (1 - distance / GLOW_RADIUS) * this.glow : 0;
      for (const ripple of this.ripples) {
        const age = time - ripple.start;
        const fromRing = Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - age * RIPPLE_SPEED);
        if (fromRing < RIPPLE_WIDTH) {
          strength = Math.max(strength, (1 - fromRing / RIPPLE_WIDTH) * (1 - age / RIPPLE_MS));
        }
      }

      if (strength > LIT_THRESHOLD) {
        lit.push(x, y, strength, distance, dx, dy);
      } else {
        // A slow diagonal wave decides which of the four opacities this dot has right now.
        const wave = 0.5 + 0.5 * Math.sin((x * 0.7 + y) * 0.011 - time * 0.0012);
        resting[Math.min(3, Math.floor(wave * 4))].rect(x - 0.8, y - 0.8, 1.6, 1.6);
      }
    }

    resting.forEach((path, level) => {
      context.fillStyle = `rgba(255,255,255,${SHIMMER[level]})`;
      context.fill(path);
    });

    // Lit dots take the accent colour, grow, and are pushed away from the centre of the glow.
    for (let i = 0; i < lit.length; i += 6) {
      const strength = lit[i + 2];
      const distance = lit[i + 3];
      const push = strength * strength * 10;
      const x = lit[i] + (distance ? (lit[i + 4] / distance) * push : 0);
      const y = lit[i + 1] + (distance ? (lit[i + 5] / distance) * push : 0);

      context.fillStyle = `rgba(${this.accent},${(0.2 + strength * 0.8).toFixed(3)})`;
      context.beginPath();
      context.arc(x, y, 0.9 + strength * 1.9, 0, Math.PI * 2);
      context.fill();
    }

    this.frame = this.running() && !this.reducedMotion ? requestAnimationFrame(this.draw) : 0;
  };
}
