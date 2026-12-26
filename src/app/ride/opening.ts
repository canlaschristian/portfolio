import { type Point, cameraDistance, onScreen } from './cameras';
import { WHEEL_RADIUS } from './jeepney/dimensions';
import { type Drawing, layout } from './layout';
import { clamp, glide, lerp, rad, smoothstep } from './maths';
import { wide } from './media';
import type { Shot } from './types';

/*
 * The opening: the loading screen turns into the first screen, in one shot.
 *
 * Everybody is on board. A light runs along the drawn jeepney, and behind it the jeepney is made of
 * steel. When the light has reached the headlights, the jeepney drives off: LOADING drops away, the
 * camera goes round to the front, and the name of the page comes up behind the road like the sun.
 * The road sinks on to the bottom of the screen and turns into the kerb of the first screen, which
 * uncovers the text. In the end the jeepney stops at it.
 *
 * All of it hangs on one clock, and everything is worked out from the place that it has in the end.
 * So nothing jumps when it is over, whatever the window looks like.
 */

/**
 * When the jeepney moves off, when the road has stretched from edge to edge, so that the name can
 * come up behind it, when the name is in its place, and when the jeepney has stopped and all this is
 * over, in milliseconds.
 */
const START = 280;
const STRETCHED = 330;
const RISEN = 950;
export const STOP = 1400;

/**
 * When the road leaves the wheels, and when it is at the kerb. Until it leaves them the whole name
 * stands on it for a moment. On a tall screen the letters are lower, so they are up sooner.
 */
const ROAD = {
  wide: { leaves: 640, sunk: 1020 },
  tall: { leaves: 560, sunk: 980 },
};

/**
 * How long the light takes from one end to the other, and where it begins and ends, in metres. It
 * begins behind the shadow of the jeepney, which would otherwise be there at once, and ends in front
 * of the headlights.
 */
const LIGHT = { milliseconds: 300, from: -3.75, to: 4.1 };

/**
 * How far the jeepney drives, in metres: almost four. More would turn the wheels so fast that they
 * seem to go backwards. It is in eighths of a turn, because there are eight holes in a wheel: so
 * they begin where they are drawn.
 */
const WAY = 13 * (Math.PI / 4) * WHEEL_RADIUS;

/** How much further than the name the jeepney gets, as a share of the width of the screen. */
const LEAD = 0.06;

/** The height of the kerb at the bottom of the first screen, and that of the menu, in pixels. */
const KERB = 12;
const MENU = 58;

/** Where a front wheel touches the road. It is the lowest point of the jeepney. */
const FRONT_WHEEL: Point = [2.2, 0, 0.9];

/** The front end, to either side, below and above. */
const NOSE: readonly Point[] = [0.02, 2.42].flatMap((y) =>
  [-0.95, 0.95].map((z): Point => [3.05, y, z]),
);

/** One moment of the opening. Where something is, is in pixels. */
export interface Opening {
  readonly shot: Shot;
  /** How far the jeepney still has to drive, in metres. */
  readonly left: number;
  /** Where the light is, in metres along the jeepney. It is steel up to there, and drawn from there on. */
  readonly light: number;
  /** How bright the headlights are, 0 to 1. */
  readonly lamps: number;
  /**
   * The road: how far down the screen it is. `reach`: from 0, as long as on the loading screen, to
   * 1, from edge to edge. `thick`: how many times as thick as on the loading screen.
   */
  readonly road: { readonly y: number; readonly reach: number; readonly thick: number };
  /** The words of the loading screen: from 0, in their place, to 1, out of the window. */
  readonly fall: number;
  /** The giant word: how far it is from its place. The text below it comes up with it. */
  readonly word: { readonly x: number; readonly y: number };
  /** The menu: from 0, not there, to 1. */
  readonly menu: number;
}

/**
 * The opening after `ms` milliseconds, or `null` when it is over, or was never possible. `hero`: the
 * shot of the first screen.
 */
export function openingAt(ms: number, hero: Shot): Opening | null {
  const { drawing, width, height, tallHeight } = layout;
  if (!drawing || ms >= STOP) {
    return null;
  }
  const between = (from: number, to: number) => clamp((ms - from) / (to - from));
  const { leaves, sunk } = ROAD[wide.matches ? 'wide' : 'tall'];

  const side = sideShot(drawing, hero);
  const way = brake(between(START, STOP));
  const turned = brake(between(380, STOP));
  const placed = glide(between(START, 700) ** 0.9);

  // The wheels come down the screen while the jeepney comes nearer. The road is under them until the
  // name has risen. Then it sinks on without them.
  const start = onScreen(side, FRONT_WHEEL).y;
  const end = onScreen(hero, FRONT_WHEEL).y;
  const wheels = lerp(start, end, glide(between(START, STOP) ** 0.8));
  const kerb = tallHeight - KERB;
  const y = lerp(wheels + drawing.ground - start, kerb, glide(between(leaves, sunk)));

  // The front end goes to its place, and the camera moves everything behind it the same way. The
  // jeepney gains a little on that: it drives.
  const pan = noseOf(side) - noseOf(hero);
  const nose = noseOf(hero) + pan * (1 - placed);
  const below = (1 - between(STRETCHED, RISEN)) ** 2;

  const scale = scaleOf(side) * (scaleOf(hero) / scaleOf(side)) ** turned;
  const shot: Shot = {
    ...hero,
    fov: lerp(side.fov, hero.fov, turned),
    yaw: lerp(side.yaw, hero.yaw, turned),
    pitch: lerp(side.pitch, hero.pitch, turned),
    az: lerp(side.az, hero.az, turned),
    bw: (hero.w * scale) / width,
    bh: (hero.h * scale) / height,
  };
  shot.cx += (nose - noseOf(shot)) / width;
  shot.cy += (wheels - onScreen(shot, FRONT_WHEEL).y) / height;

  return {
    shot,
    left: WAY * (1 - way),
    light: lerp(LIGHT.from, LIGHT.to, ms / LIGHT.milliseconds),
    lamps: smoothstep(240, START, ms) * smoothstep(640, 420, ms),
    road: {
      y,
      reach: smoothstep(START, STRETCHED, ms),
      thick: 1 + clamp((y - drawing.ground) / (kerb - drawing.ground)),
    },
    fall: between(250, 470) ** 1.7, // From the moment when the light is in the headlights.
    word: {
      x: (pan + LEAD * width) * (1 - placed),
      y: (drawing.ground + KERB / 2 - MENU) * below,
    },
    menu: smoothstep(760, 960, ms),
  };
}

/** How the jeepney appears on the page. */
export type Entrance =
  /** The loading screen turns into the first screen. */
  | 'opening'
  /** The page is open. The jeepney takes the place of its picture, and flashes its headlights. */
  | 'greeting'
  /** It is there, and that is all. */
  | 'still';

/**
 * Which entrance suits the page. `isHeld`: it is still behind the loading screen; `canOpen`: and that
 * one can turn into the first screen, see `measurePage`. `isCalm`: the visitor wants less motion.
 * `scrolled`: how far down the page is, in screens.
 */
export function entrance(page: {
  readonly isHeld: boolean;
  readonly canOpen: boolean;
  readonly isCalm: boolean;
  readonly scrolled: number;
}): Entrance {
  if (page.isCalm || page.scrolled > 0.3) {
    return 'still';
  }
  if (page.isHeld) {
    return page.canOpen && page.scrolled === 0 ? 'opening' : 'still';
  }
  return 'greeting';
}

/** The live jeepney as it is drawn: from the side, through a lens so long that nothing is slanted. */
function sideShot({ x, ground, scale }: Drawing, hero: Shot): Shot {
  const { width, height } = layout;
  const middle = 1.2;
  return {
    ...hero,
    fov: 3,
    yaw: 90,
    pitch: 0,
    x: 0,
    y: middle,
    z: 0,
    cx: x / width,
    cy: (ground - middle * scale) / height,
    bw: (hero.w * scale) / width,
    bh: (hero.h * scale) / height,
    az: 88,
  };
}

/** How many pixels a metre has in a shot, at the point that the camera looks at. */
function scaleOf(shot: Shot): number {
  return layout.height / 2 / Math.tan(rad(shot.fov / 2)) / cameraDistance(shot);
}

/** How far to the right the front end reaches in a shot, in pixels. */
function noseOf(shot: Shot): number {
  return Math.max(...NOSE.map((point) => onScreen(shot, point).x));
}

/** From 0 to 1 the way a driver does it: soon at full speed, then braking evenly until it stands. */
function brake(v: number): number {
  const top = 0.35;
  return v < top ? (v * v) / top : 1 - (1 - v) ** 2 / (1 - top);
}
