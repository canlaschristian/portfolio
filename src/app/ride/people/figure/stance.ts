import { Quaternion, Vector3 } from 'three';
import { lerp } from '../../maths';
import type { Side } from './body';

/*
 * How somebody holds themselves. A stance only says where the hips, the hands and the feet are, and
 * how the body and the head are turned; `skeleton.ts` finds the knees and the elbows that go with
 * it.
 *
 * Places are in the space that somebody is in: the jeepney, or the road. Angles are in radians, and
 * a heading of 0 looks along +z.
 */

export interface Stance {
  /** The place in the middle between the hip joints. */
  readonly hips: Vector3;
  /** The heading of the hips, and how far they lean forward. */
  heading: number;
  tilt: number;
  /** On top of that, how far the upper body is turned, and how far it bends forward. */
  twist: number;
  bow: number;
  /** And how the brakes and the bends sway it. (A quaternion is a turn round any axis.) */
  readonly sway: Quaternion;
  /** The heading of the head, and how far it looks down. */
  gaze: number;
  nod: number;
  /** 0 standing, 1 in a seat: this decides what idle hands do. */
  seated: number;
  /** How the arms swing while walking: + is the left one forward. */
  swing: number;
  /** How much of them can be seen, 0 to 1. People fade in and out. */
  seen: number;
  readonly feet: Readonly<Record<Side, Foot>>;
  /** What the hands do; `null` when they have nothing to do. */
  readonly hands: Record<Side, Task | null>;
}

export interface Foot {
  /** Its place on the ground. */
  readonly at: Vector3;
  heading: number;
  /** How far the toes point down. */
  pitch: number;
}

/** What a hand does. */
export interface Hold {
  /** Where the middle of the palm is. */
  readonly at: Vector3;
  /** Which way the fingers point, and which way the palm looks. */
  readonly fingers: Vector3;
  readonly palm: Vector3;
  /** How far the fingers are closed, in radians. */
  readonly curl: number;
}

/** A hold that a hand is on its way to. */
export interface Task extends Hold {
  /** How far the hand has got from being idle to this hold, 0 to 1. */
  readonly k: number;
}

/** How far the fingers are closed when a hand rests, and when it holds on to something. */
export const RELAXED = 0.3;
export const GRIP = 1.5;

export const X_AXIS = new Vector3(1, 0, 0);
export const Y_AXIS = new Vector3(0, 1, 0);
export const Z_AXIS = new Vector3(0, 0, 1);

/** Somebody who stands there with nothing to do, for others to change. */
export function relaxed(): Stance {
  const foot = (): Foot => ({ at: new Vector3(), heading: 0, pitch: 0 });
  return {
    hips: new Vector3(),
    heading: 0,
    tilt: 0,
    twist: 0,
    bow: 0,
    sway: new Quaternion(),
    gaze: 0,
    nod: 0,
    seated: 0,
    swing: 0,
    seen: 1,
    feet: { left: foot(), right: foot() },
    hands: { left: null, right: null },
  };
}

/** The hold that lies the share `k` of the way from one to another. */
export function blendHolds(a: Hold, b: Hold, k: number): Hold {
  if (k <= 0) {
    return a;
  }
  if (k >= 1) {
    return b;
  }
  return {
    at: a.at.clone().lerp(b.at, k),
    fingers: a.fingers.clone().lerp(b.fingers, k).normalize(),
    palm: a.palm.clone().lerp(b.palm, k).normalize(),
    curl: lerp(a.curl, b.curl, k),
  };
}

/** Turned to a heading, and then tilted forward. */
export function turned(heading: number, tilt = 0): Quaternion {
  const forward = new Quaternion().setFromAxisAngle(X_AXIS, tilt);
  return new Quaternion().setFromAxisAngle(Y_AXIS, heading).multiply(forward);
}
