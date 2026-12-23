import type { Vector3 } from 'three';
import { clamp, glide, lerp, smoothstep } from '../maths';
import { vec } from '../three-helpers';
import { BODY, STANDING } from './figure/body';
import { Foot, Stance, relaxed } from './figure/stance';

/* Walking from one foothold to the next, and sitting down. */

/** A place where a foot comes down. */
export interface Foothold {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
}

/** One foot stands at `now`, while the other one swings from `was` to `next`. */
interface Step {
  readonly was: Foothold;
  readonly now: Foothold;
  readonly next: Foothold;
  /** How far through this step, 0 to 1. */
  readonly t: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
}

/**
 * Somebody who has taken `n` steps along these footholds; `n` can lie between two steps. The even
 * footholds are for the left foot. `size`: how tall they are.
 */
export function walking(footholds: readonly Foothold[], n: number, size: number): Stance {
  const last = footholds.length - 1;
  const walked = clamp(n, 0, last);
  const i = Math.min(Math.floor(walked), last - 1);
  const isFirst = i === 0;
  const step: Step = {
    was: isFirst ? beforeTheFirst(footholds) : footholds[i - 1],
    now: footholds[i],
    next: footholds[i + 1],
    t: walked - i,
    isFirst,
    isLast: i === last - 1,
  };

  const stance = relaxed();
  const { left, right } = stance.feet;
  const [standing, swinging] = i % 2 ? [right, left] : [left, right];
  stand(standing, step);
  swing(swinging, step);

  stance.hips.copy(hipsOver(step, left.at, right.at, size));
  stance.heading = midway(step, 'heading');
  stance.gaze = stance.heading;

  // The arms swing against the legs, and come to rest before the last step.
  stance.swing = -Math.cos(Math.PI * n) * 0.8 * (1 - smoothstep(last - 2.5, last - 1.5, n));
  stance.twist = -0.1 * stance.swing;

  // On a step up or down people bend forward and look at their feet.
  const { was, now, next, t } = step;
  const steep = lerp(Math.abs(now.y - was.y), Math.abs(next.y - now.y), t);
  stance.bow = 0.06 + 0.75 * steep;
  stance.nod = 0.08 + 0.6 * steep;
  return stance;
}

/** Where the right foot was before the first step. */
function beforeTheFirst([left, right, nextLeft]: readonly Foothold[]): Foothold {
  const before = (key: keyof Foothold) => right[key] - nextLeft[key] + left[key];
  return { x: before('x'), y: before('y'), z: before('z'), heading: before('heading') };
}

/** Between the two footholds, on the way to the middle of the next two. */
function midway({ was, now, next, t }: Step, key: keyof Foothold): number {
  return lerp((was[key] + now[key]) / 2, (now[key] + next[key]) / 2, t);
}

function stand(foot: Foot, { now, t, isLast }: Step): void {
  foot.at.set(now.x, now.y, now.z);
  foot.heading = now.heading;
  foot.pitch = isLast ? 0 : 0.5 * smoothstep(0.7, 1, t); // The heel comes up.
}

function swing(foot: Foot, { was, next, t, isFirst }: Step): void {
  // A foot stands for a little more than one step.
  const k = clamp((t - 0.12) / 0.88);
  const along = smoothstep(0, 1, k);
  const climb = next.y - was.y;
  // Up early, down late, so that it never goes through the edge of a step.
  const up = climb > 0 ? smoothstep(0, 0.65, k) : smoothstep(0.35, 1, k);
  const arc = (0.06 + 0.2 * Math.abs(climb)) * Math.sin(Math.PI * k);
  foot.at.set(
    lerp(was.x, next.x, along),
    lerp(was.y, next.y, up) + arc,
    lerp(was.z, next.z, along),
  );
  foot.heading = lerp(was.heading, next.heading, along);
  // It pushes off with the toes, and lands on the heel.
  const pushes = (isFirst ? 0 : 0.5) * (1 - smoothstep(0, 0.4, k));
  const lands = 0.22 * Math.sin(Math.PI * smoothstep(0.45, 1, k));
  foot.pitch = pushes - lands;
}

/** The hips are between the feet, and never further from the ground than a leg is long. */
function hipsOver(step: Step, left: Vector3, right: Vector3, size: number): Vector3 {
  const { was, now, next, t } = step;
  const ground = lerp(Math.min(was.y, now.y), Math.min(now.y, next.y), smoothstep(0, 1, t));
  const leg = (STANDING - BODY.ankle) * size;
  const apart = Math.hypot(left.x - right.x, left.z - right.z) / 2;
  const height = Math.sqrt(leg * leg - Math.min(apart, leg * 0.8) ** 2);
  return vec(midway(step, 'x'), ground + BODY.ankle * size + height - 0.012, midway(step, 'z'));
}

/**
 * Lets somebody who stands in front of a seat sit down in it. The hips go back first, then down,
 * while the body bends forward. `k`: 0 to 1.
 */
export function sitDown(stance: Stance, seat: Stance, k: number): void {
  const back = glide(k * 1.2);
  const down = smoothstep(0.12, 1, k);
  stance.hips.set(
    lerp(stance.hips.x, seat.hips.x, back),
    lerp(stance.hips.y, seat.hips.y, down),
    lerp(stance.hips.z, seat.hips.z, back),
  );
  for (const angle of ['heading', 'tilt', 'twist', 'bow', 'gaze', 'nod'] as const) {
    stance[angle] = lerp(stance[angle], seat[angle], glide(k));
  }
  const bends = Math.sin(Math.PI * clamp(k));
  stance.tilt += 0.3 * bends;
  stance.bow += 0.3 * bends;
  stance.nod += 0.2 * bends;
  stance.seated = down;
}
