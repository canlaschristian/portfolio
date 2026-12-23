import { EXPERIENCE } from '../content/experience';
import { clamp, lerp } from './maths';
import type { PaletteColour } from './palette';
import type { RoadPoint } from './types';

/*
 * The route: straight runs joined by quarter turns, with one stop for each job.
 * Distances along the road are in metres.
 */

/** How far apart the points are that describe the road. */
const STEP = 0.1;

const road = layRoad();

function layRoad(): readonly RoadPoint[] {
  const points: RoadPoint[] = [];
  let x = 0;
  let z = 0;
  let heading = 0;

  /** The next `metres` of road, which turn by `angle` on the way. */
  const add = (metres: number, angle = 0) => {
    const steps = Math.round(metres / STEP);
    for (let i = 0; i < steps; i++) {
      points.push({ x, z, heading });
      heading += angle / steps;
      x += Math.cos(heading) * STEP;
      z += Math.sin(heading) * STEP;
    }
  };

  const quarter = Math.PI / 2;
  add(20);
  add(7.2, quarter);
  add(13);
  add(7.2, -quarter);
  add(13);
  add(7.2, quarter);
  add(13);
  add(7.2, -quarter);
  add(80);
  return points;
}

/** The point of the road `metres` from its start. */
export function roadAt(metres: number): RoadPoint {
  if (metres <= 0) {
    return { x: metres, z: 0, heading: 0 };
  }
  const i = Math.min(road.length - 2, Math.floor(metres / STEP));
  const k = metres / STEP - i;
  const a = road[i];
  const b = road[i + 1];
  return {
    x: lerp(a.x, b.x, k),
    z: lerp(a.z, b.z, k),
    heading: lerp(a.heading, b.heading, k),
  };
}

/** The share of the section's scroll that takes the jeepney from one job to the next. */
export const LEG = 0.215;

/** The share of it at which the jeepney stands at the first stop. */
const FIRST_STOP = 0.07;

export interface Stop {
  /** Where the jeepney halts, in metres along the road. */
  readonly at: number;
  /** The share of the section's scroll at which it stands there. */
  readonly scroll: number;
  /** The town: the name on its arch, the year painted on the ground, and its colours. */
  readonly name: string;
  readonly year: string;
  readonly ground: PaletteColour;
  readonly text: PaletteColour;
  readonly sign: PaletteColour;
}

/** Where the stops are, and their colours. There is one for each job in `content/experience.ts`. */
const TOWNS: readonly Pick<Stop, 'at' | 'ground' | 'text' | 'sign'>[] = [
  { at: 13, ground: 'sky', text: 'cobalt', sign: 'red' },
  { at: 33.7, ground: 'coral', text: 'cream', sign: 'cobalt' },
  { at: 53.9, ground: 'teal', text: 'cream', sign: 'red' },
  { at: 74.1, ground: 'teal', text: 'cream', sign: 'red' },
  { at: 94.3, ground: 'mango', text: 'ink', sign: 'green' },
];

export const STOPS: readonly Stop[] = TOWNS.map((town, i) => ({
  ...town,
  scroll: FIRST_STOP + i * LEG,
  name: EXPERIENCE[i].employer,
  year: EXPERIENCE[i].year,
}));

export const LATEST_STOP = STOPS[STOPS.length - 1];

/** The number of the stop that is nearest at a share of the section's scroll. */
export function nearestStop(scroll: number): number {
  return clamp(Math.round((scroll - FIRST_STOP) / LEG), 0, STOPS.length - 1);
}

/** Where the jeepney parks for Projects, where it stops for Contact, and where the road ends. */
export const PARK = LATEST_STOP.at + 15;
export const END = PARK + 8;
export const LAST = LATEST_STOP.at + 26;

/** How far away the jeepney is when it starts to drive in. */
export const ARRIVE = 26;

/**
 * The drive-in: out of the distance, straight towards the visitor, then a turn onto its mark, so
 * that it never crosses the text. `left`: metres still to go.
 */
export function driveIn(left: number): RoadPoint {
  const radius = 6;
  const run = 0.3;
  const turn = 0.62;
  if (left <= run) {
    return { x: -left, z: 0, heading: 0 };
  }
  const heading = clamp((left - run) / radius, 0, turn);
  const straight = Math.max(0, left - run - radius * turn);
  return {
    x: -run - radius * Math.sin(heading) - Math.cos(heading) * straight,
    z: radius * (Math.cos(heading) - 1) - Math.sin(heading) * straight,
    heading,
  };
}
