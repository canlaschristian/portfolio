import { WHEEL_RADIUS } from './jeepney/dimensions';
import { changeOf, through } from './layout';
import { approach, clamp, glide, lerp, smoothstep } from './maths';
import { END, LATEST_STOP, LEG, PARK, STOPS } from './route';
import { uniforms } from './studio/uniforms';
import type { Frame, Jeepney } from './types';

/* How the jeepney moves: the distance it has driven, its weight on the springs, and its pose. */

/** How nearly the ride stops at an arch: 1 is a dead stop, 0 is no stop at all. */
const CREEP = 0.9;

/** Metres driven, as a function of the scroll position only. */
export function distanceDriven(): number {
  const x2 = changeOf(2);
  const d3 = through(3);
  const x3 = changeOf(3);
  const x4 = changeOf(4);
  /** The speed at a stop, in metres per leg of scrolling. */
  const slow = (1 - CREEP) * (STOPS[1].at - STOPS[0].at);

  if (x2 <= 0) {
    return 0;
  }
  if (x4 > 0) {
    return lerp(PARK, END, smoothstep(0, 0.66, x4));
  }
  if (x3 > 0) {
    return lerp(LATEST_STOP.at + (slow * (1 - LATEST_STOP.scroll)) / LEG, PARK, glide(x3));
  }
  if (x2 < 1) {
    return lerp(0, 5, x2 * x2);
  }

  const legs = (d3 - STOPS[0].scroll) / LEG;
  const i = Math.floor(legs + 1e-6);
  const t = legs - i;
  if (i < 0) {
    // From the first scene into the first stop, leaving at one speed and arriving at another.
    const w = STOPS[0].scroll / LEG;
    const q = clamp((t - 1 + w) / w);
    const q2 = q * q;
    const q3 = q2 * q;
    return (
      5 * (2 * q3 - 3 * q2 + 1) +
      3 * (q3 - 2 * q2 + q) +
      STOPS[0].at * (3 * q2 - 2 * q3) +
      slow * w * (q3 - q2)
    );
  }
  if (i >= STOPS.length - 1) {
    return LATEST_STOP.at + slow * t;
  }
  return lerp(
    STOPS[i].at,
    STOPS[i + 1].at,
    t - (CREEP * Math.sin(2 * Math.PI * t)) / (2 * Math.PI),
  );
}

/**
 * The body dips and leans on its springs when the ride speeds up, brakes or turns, and the aerials
 * whip on springs of their own. The `…Speed` fields are how fast each of these is changing.
 */
const springs = {
  /** Where the jeepney was in the last frame, or `null` when it has to be put there afresh. */
  last: null as number | null,
  speed: 0,
  pitch: 0,
  pitchSpeed: 0,
  roll: 0,
  rollSpeed: 0,
  whip: 0,
  whipSpeed: 0,
};

/** Lets the springs come to rest at once: the next frame starts from a standstill. */
export function settle(): void {
  springs.last = null;
}

/** Gives the body one push on its springs. */
export function rock(push: number): void {
  springs.pitchSpeed += push;
}

/** Whether something is still moving that would look odd if the drawing stopped now. */
export function isSwaying(): boolean {
  return (
    Math.abs(springs.pitch) + Math.abs(springs.pitchSpeed) + Math.abs(springs.rollSpeed) > 0.008 ||
    Math.abs(springs.whip) + Math.abs(springs.whipSpeed) > 0.03
  );
}

/** Moves the springs on by `dt` seconds. `travelled`: metres driven; `bend`: how sharply the road turns. */
export function weigh(travelled: number, bend: number, dt: number): Readonly<typeof springs> {
  const o = springs;
  if (o.last === null || !dt || Math.abs(travelled - o.last) > 12) {
    return Object.assign(o, {
      last: travelled,
      speed: 0,
      pitch: 0,
      pitchSpeed: 0,
      roll: 0,
      rollSpeed: 0,
      whip: 0,
      whipSpeed: 0,
    });
  }

  const speed = (travelled - o.last) / dt;
  o.last = travelled;
  o.speed = approach(o.speed, speed, 10, dt);
  /** -1 braking hard, 1 pulling away hard. */
  const push = Math.tanh((speed - o.speed) * 1.1);

  // The fourth power is the bump stop: soft in normal use, hard at the limit.
  const pitchStop = o.pitch * (o.pitch / 0.05) ** 4;
  o.pitchSpeed += ((push * 0.062 - o.pitch - pitchStop) * 70 - o.pitchSpeed * 5) * dt;
  o.pitch = clamp(o.pitch + o.pitchSpeed * dt, -0.065, 0.065);

  const rollStop = o.roll * (o.roll / 0.065) ** 4;
  o.rollSpeed += ((-bend * 0.13 - o.roll - rollStop) * 70 - o.rollSpeed * 5) * dt;
  o.roll = clamp(o.roll + o.rollSpeed * dt, -0.08, 0.08);

  const wind = Math.tanh(speed / 12) * 0.16;
  o.whipSpeed += ((push * 0.3 + wind - o.whip) * 240 - o.whipSpeed * 6.5) * dt;
  o.whip += o.whipSpeed * dt;
  return o;
}

/** Puts the jeepney on the road: its place, its lean, its wheels, and the roof that comes off. */
export function pose(jeepney: Jeepney, f: Frame): void {
  const { root, car, roof, wheels } = jeepney;
  const { x, z, heading } = f.jeepney;
  root.position.set(x, 0, z);
  root.rotation.y = -heading;
  car.rotation.set(f.roll, 0, f.pitch);
  car.position.y = -Math.abs(f.pitch) * 0.25;

  // The front wheels follow the pointer while the jeepney waits, and the road once it drives.
  const steer = f.pointer * 0.5 * (1 - smoothstep(0, 0.25, f.x0)) - Math.atan((3.3 * f.bend) / 2.4);
  wheels.forEach((wheel, i) => {
    wheel.rotation.z = -f.travelled / WHEEL_RADIUS;
    wheel.rotation.y = i < 2 ? steer : 0;
  });

  // The roof lifts off for the fare. Later, when the camera looks straight down, it slides back on
  // from the rear and settles.
  const home = glide(smoothstep(0.06, 0.62, f.x2));
  const off = glide(smoothstep(0.08, 0.82, f.x0)) - home;
  roof.visible = off < 0.985;
  if (f.x2 > 0) {
    roof.position.set(-9 * (1 - home), 0.28 * (1 - smoothstep(0.9, 1, home)), 0);
    roof.rotation.z = 0;
  } else {
    roof.position.set(0, 7 * off * off, 0);
    roof.rotation.z = 0.12 * Math.sin(off * Math.PI);
  }

  // Para po: the nose goes down as it brakes, then rocks back.
  if (f.x4 > 0) {
    car.rotation.z +=
      -0.04 * smoothstep(0.36, 0.52, f.x4) * (1 - smoothstep(0.64, 0.72, f.x4)) +
      0.016 * smoothstep(0.64, 0.73, f.x4) * (1 - smoothstep(0.75, 0.86, f.x4));
  }

  // What the steel and the ribbons have to know.
  uniforms.uCar.value.set(x, z, Math.cos(heading), Math.sin(heading));
  uniforms.uRoof.value = 1 - smoothstep(0, 0.3, off);
  uniforms.uRoad.value = smoothstep(0.1, 0.6, f.x2) * (1 - smoothstep(0.2, 0.8, f.x3));
  uniforms.uWind.value.set(clamp(f.speed * 0.06 + f.pitch * 5, -0.3, 0.5), f.travelled * 5, f.whip);
}
