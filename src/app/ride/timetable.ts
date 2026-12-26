import { HALTS } from '../shared/places';
import { positionOf } from './layout';
import { approach, clamp, lerp } from './maths';

/*
 * How long the ride takes on a phone. There one swipe brings the page to the next finished picture
 * in less than half a second. If the ride kept up with that, nobody could see what happens on the
 * way, such as eleven passengers getting on. So every scene takes its time, whatever the swipe was.
 */

/** A place, and how many seconds the ride takes to get there from the one before. */
type Line = readonly [section: number, through: number, change: number, seconds: number];

/** For a stretch on which there is nothing to see: the picture should answer a swipe at once. */
const SKIP = 0.1;

/**
 * Between two lines the ride goes evenly. Each of the finished pictures in `HALTS` has a line, and so
 * has every moment when something begins or ends between them.
 */
export const TIMETABLE: readonly Line[] = [
  [0, 0, 0, 0],
  // The roof lifts off.
  [0, 0, 0.12, SKIP],
  [0, 0, 0.93, 1.7],
  [1, 0.06, 0, SKIP],
  // The fare goes from hand to hand to the driver.
  [1, 0.45, 0, 2.1],
  [1, 0.5, 0, SKIP],
  // It drops into the tray, and the change comes back.
  [1, 0.62, 0, 0.4],
  [1, 0.93, 0, 1.6],
  [1, 1, 0, SKIP],
  // The camera goes up.
  [1, 1, 0.2, SKIP],
  [1, 1, 0.62, 1.2],
  // Eleven passengers get on, at the same pace before and after the change of the section.
  [2, 0, 0, 1.1],
  [2, 1, 0, 2.2],
  // The jeepney gets its roof back and drives off. Then it goes from job to job.
  [2, 1, 0.1, SKIP],
  [3, 0, 0, 2.1],
  [3, 0.09, 0, 1.6],
  [3, 0.285, 0, 2.4],
  [3, 0.5, 0, 2.4],
  [3, 0.715, 0, 2.4],
  [3, 0.93, 0, 2.4],
  // The rain covers come down.
  [3, 1, 0, SKIP],
  [3, 1, 0.1, SKIP],
  [3, 1, 0.93, 2.4],
  [4, 0.05, 0, SKIP],
  // One by one they go up again.
  [4, 0.13, 0, SKIP],
  [4, 0.32, 0, 1.6],
  [4, 0.42, 0, SKIP],
  [4, 0.58, 0, 1.6],
  [4, 0.68, 0, SKIP],
  [4, 0.84, 0, 1.6],
  [4, 0.92, 0, SKIP],
  // Night falls, the jeepney brakes, and somebody gets off.
  [4, 1, 0.08, SKIP],
  [5, 0, 0, 2.8],
];

/** How soon the picture is where the page is when nothing holds it up; see `approach`. */
export const EAGERNESS = 8.5;

/** How much faster it goes back: whoever swipes back has seen the scene already. */
const REWIND = 1.6;

/** In about this time the ride catches up with what was swiped over, in seconds. */
const CATCH_UP = 0.3;

/** A line of the timetable as it is for this window: the scroll position, and the time in seconds. */
interface Point {
  readonly position: number;
  readonly time: number;
}

/**
 * Moves the picture towards the page for `dt` seconds. Both are scroll positions.
 *
 * It is never faster than the timetable. But whoever swipes on before it has arrived does not have
 * to sit through everything in between: it hurries through that, and only the last scene, the one
 * that leads to where the page is, takes its time again.
 */
export function rideOn(picture: number, page: number, dt: number): number {
  const points = timetable();
  const timeOf = (position: number) => read(points, 'position', 'time', position);
  const now = timeOf(picture);
  const goal = timeOf(page);
  const direction = Math.sign(goal - now);

  const rests = HALTS.flatMap((halts, section) =>
    halts.map((halt) => timeOf(positionOf(section, halt))),
  );
  /** The finished picture that the page is nearest to: the last scene leads there. */
  const last = rests.reduce(
    (best, time, i) => (Math.abs(time - goal) < Math.abs(rests[best] - goal) ? i : best),
    0,
  );
  /** How far it still is to where that scene begins. */
  const late = Math.max(0, ((rests[last - direction] ?? now) - now) * direction);

  const most = dt * ((direction < 0 ? REWIND : 1) + late / CATCH_UP);
  const next = clamp(approach(now, goal, EAGERNESS, dt), now - most, now + most);
  return read(points, 'time', 'position', next);
}

function timetable(): readonly Point[] {
  let time = 0;
  return TIMETABLE.map(([section, through, change, seconds]) => {
    time += seconds;
    return { position: positionOf(section, through, change), time };
  });
}

/**
 * Looks up the time for a position, or the position for a time. Beyond the first and the last line
 * it goes on evenly.
 */
function read(points: readonly Point[], from: keyof Point, to: keyof Point, value: number): number {
  const next = points.findIndex((point) => point[from] > value);
  const i = next < 0 ? points.length - 1 : Math.max(1, next);
  const [a, b] = [points[i - 1], points[i]];
  return lerp(a[to], b[to], (value - a[from]) / (b[from] - a[from]));
}
