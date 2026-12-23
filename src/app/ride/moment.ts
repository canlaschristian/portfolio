import { currentShot } from './cameras';
import type { Drives } from './drives';
import { fareAt, stepOf } from './fare/timing';
import { changeOf, through } from './layout';
import { smoothstep } from './maths';
import { distanceDriven, weigh } from './motion';
import { fareWay } from './people/fare-way';
import type { Play } from './play';
import { mirroredColour } from './road/town-colours';
import { driveIn, roadAt } from './route';
import type { Frame } from './types';

/** Half the distance over which the bend of the road is measured, in metres. */
const REACH = 1.2;

export interface Circumstances {
  /** Seconds since the last frame. */
  readonly dt: number;
  /** The clock, in milliseconds. */
  readonly now: number;
  readonly drives: Drives;
  readonly play: Play;
  /** The pointer across the window, from -1 to 1. */
  readonly pointer: number;
  /** 1 while the visitor points at "Email me". */
  readonly brake: number;
}

/** Works out once what every part of the ride needs to know about this moment. */
export function momentAt({ dt, now, drives, play, pointer, brake }: Circumstances): Frame {
  const x4 = changeOf(4);
  const d3 = through(3);
  const fare = fareAt(through(1));

  const goal = distanceDriven();
  const { left } = drives;
  const travelled = goal - left;
  /** On its way to the first screen: that road is not the one of the jobs. */
  const isArriving = left > 0 && !goal;
  const jeepney = isArriving ? driveIn(left) : roadAt(travelled);
  const bend = isArriving
    ? driveIn(left - REACH).heading - driveIn(left + REACH).heading
    : roadAt(travelled + REACH).heading - roadAt(travelled - REACH).heading;
  const { pitch, roll, whip, speed } = weigh(travelled, bend, dt);

  return {
    dt,
    x0: changeOf(0),
    x1: changeOf(1),
    x2: changeOf(2),
    x3: changeOf(3),
    x4,
    d1: through(1),
    d2: through(2),
    d3,
    d4: through(4),
    night: smoothstep(0.25, 0.85, x4),
    shot: currentShot(),
    travelled,
    jeepney,
    watched: roadAt(goal),
    bend,
    pitch,
    roll,
    whip,
    speed,
    wink: drives.headlights(now),
    brake,
    pointer,
    sweep: drives.sweep(now),
    ...play,
    ...fare,
    coin: fareWay(stepOf(fare)),
    field: mirroredColour(d3),
  };
}
