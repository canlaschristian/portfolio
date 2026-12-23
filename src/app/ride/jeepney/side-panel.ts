import { smoothstep } from '../maths';
import type { Painter } from '../painting';
import { ENAMEL } from '../palette';
import { REAR_ARCH } from './cabin';
import { DIAMONDS_PER_METRE } from './quilt';

/*
 * The painting on the side panel: blue above, and below it cream, red and yellow stripes that
 * follow one long wave. It is drawn in metres, in the jeepney's own space: x runs from the back to
 * the front, and y up.
 */

/** Where it is on the jeepney: its lower rear corner, and its size. */
export const PANEL = { x: -2.715, y: 0.53, width: 3.5, height: 0.8 } as const;
const FRONT = PANEL.x + PANEL.width;
const TOP = PANEL.y + PANEL.height;

/** What follows the wave: from where to where, in metres below it. */
export const STRIPES = [
  // Three fine lines in a lighter blue, just above the wave. They get finer towards the top.
  { colour: '#6f93ff', from: -0.045 - 0.009, to: -0.045 },
  { colour: '#6f93ff', from: -0.066 - 0.006, to: -0.066 },
  { colour: '#6f93ff', from: -0.083 - 0.004, to: -0.083 },

  { colour: ENAMEL.cream, from: 0, to: 0.012 },
  { colour: ENAMEL.red, from: 0.012, to: 0.075 },
  { colour: ENAMEL.yellow, from: 0.09, to: 0.125 },
] as const;

/** A red ring round the wheel, as on the front wings. */
export const WHEEL_RING = { radius: 0.535, width: 0.06 } as const;

/** The height of something along the side. */
type Line = (x: number) => number;

/** The wave: low behind the wheel, high over it, and highest at the front. */
const wave: Line = (x) =>
  0.7 + 0.4 * smoothstep(-2.6, -1.6, x) + 0.12 * smoothstep(-0.75, FRONT, x);

/**
 * A line that runs `distance` below the wave, and closes in on it towards the front, so that the
 * stripes run out to a point.
 */
export function below(distance: number): Line {
  return (x) => wave(x) - distance * (1 - 0.82 * smoothstep(-0.7, FRONT, x));
}

/** `relief`: the light and shadow of the pressed steel. */
export function sidePanelPainter(relief: HTMLCanvasElement): Painter {
  return (g, width) => {
    const scale = width / PANEL.width;
    g.setTransform(scale, 0, 0, -scale, -PANEL.x * scale, TOP * scale);
    paintGround(g);
    paintStripes(g);
    paintWheelRing(g);
    addRelief(g, relief);
    cutOutWheel(g);
  };
}

function paintGround(g: CanvasRenderingContext2D): void {
  const blue = g.createLinearGradient(0, TOP, 0, 0.62);
  blue.addColorStop(0, '#2148c8');
  blue.addColorStop(0.5, '#16329c');
  blue.addColorStop(1, '#0e2272');
  fillBetween(g, blue, () => TOP, wave);
}

function paintStripes(g: CanvasRenderingContext2D): void {
  for (const { colour, from, to } of STRIPES) {
    fillBetween(g, colour, below(from), below(to));
  }

  // One straight line, along the upper edge of the panel.
  g.fillStyle = ENAMEL.yellow;
  g.fillRect(PANEL.x, TOP - 0.035, PANEL.width, 0.009);
}

/** Fills the space between two lines, from the back to the front. */
function fillBetween(
  g: CanvasRenderingContext2D,
  colour: string | CanvasGradient,
  upper: Line,
  lower: Line,
): void {
  const along = Array.from({ length: 81 }, (_, i) => PANEL.x + (PANEL.width * i) / 80);
  g.fillStyle = colour;
  g.beginPath();
  for (const x of along) {
    g.lineTo(x, upper(x));
  }
  for (const x of along.reverse()) {
    g.lineTo(x, lower(x));
  }
  g.fill();
}

function paintWheelRing(g: CanvasRenderingContext2D): void {
  g.lineWidth = WHEEL_RING.width;
  g.strokeStyle = ENAMEL.red;
  circleRoundWheel(g, WHEEL_RING.radius);
  g.stroke();
}

/** The paint lies on the pressed steel, so its diamonds show through. */
function addRelief(g: CanvasRenderingContext2D, relief: HTMLCanvasElement): void {
  const pattern = g.createPattern(relief, 'repeat')!;
  const pixel = 1 / DIAMONDS_PER_METRE / relief.width;
  pattern.setTransform(new DOMMatrix([pixel, 0, 0, -pixel, 0, 0]));
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = pattern;
  g.fillRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
}

/** No paint over the wheel itself. */
function cutOutWheel(g: CanvasRenderingContext2D): void {
  g.globalCompositeOperation = 'destination-out';
  circleRoundWheel(g, REAR_ARCH.radius);
  g.fill();
}

function circleRoundWheel(g: CanvasRenderingContext2D, radius: number): void {
  g.beginPath();
  g.arc(REAR_ARCH.x, REAR_ARCH.y, radius, 0, 7); // once round is 6.28, so this is a whole circle
}
