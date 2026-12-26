import type { PerspectiveCamera } from 'three';
import { capHeight } from '../shared/giant-words';
import { parkingPlace } from '../shared/parking-place';
import { changeOf, layout, through } from './layout';
import { clamp, glide, lerp, rad, smoothstep } from './maths';
import { wide } from './media';
import { distanceDriven } from './motion';
import { Page, copyHeight, paddingBelow } from './page';
import { LEG, STOPS, roadAt } from './route';
import type { Frame, Shot } from './types';

/* The camera: one shot for each section, blended into the next, and fitted to the text. */

/** The shots, by section. The ones for tall screens, and some for wide ones, are fitted in `fitCameras`. */
export const cameras: Readonly<Record<'wide' | 'tall', readonly Shot[]>> = {
  // prettier-ignore
  wide: [
    { fov: 21, yaw: 38, pitch: 3.5, x: 0.1, y: 1.2, z: 0, w: 5.2, h: 3.1, cx: 0.64, cy: 0.7, bw: 0.615, bh: 0.56, az: 48 },
    { fov: 20, yaw: 40, pitch: 41, x: 0, y: 1.05, z: 0, w: 5.9, h: 5.3, cx: 0.675, cy: 0.555, bw: 0.6, bh: 0.84, az: 84 },
    { fov: 15, yaw: 0, pitch: 90, x: 0.05, y: 1.2, z: 0, w: 2.4, h: 6.3, cx: 0.665, cy: 0.6, bw: 0.5, bh: 1, az: 180 },
    { fov: 17, yaw: 45, pitch: 34, x: 0, y: 1.3, z: 0, w: 8.4, h: 7.2, cx: 0.67, cy: 0.56, bw: 0.62, bh: 0.86, az: 70 },
    { fov: 20, yaw: 90, pitch: 1.2, x: -1.39, y: 1.63, z: 0.97, w: 2.66, h: 0.01, cx: 0.5, cy: 0.5, bw: 0.8, bh: 1, az: 58 },
    { fov: 21, yaw: 150, pitch: 5, x: -0.1, y: 1.2, z: 0, w: 5.2, h: 3.1, cx: 0.66, cy: 0.7, bw: 0.62, bh: 0.58, az: 84 },
  ],
  // prettier-ignore
  tall: [
    { fov: 21, yaw: 27, pitch: 6, x: 0.1, y: 1.2, z: 0, w: 4.45, h: 3.1, cx: 0.5, cy: 0.43, bw: 0.97, bh: 0.36, az: 48 },
    { fov: 20, yaw: 44, pitch: 45, x: -0.12, y: 1.15, z: 0, w: 4.9, h: 4.6, cx: 0.5, cy: 0.335, bw: 0.98, bh: 0.44, az: 84 },
    { fov: 15, yaw: 0, pitch: 90, x: 0.05, y: 1.2, z: 0, w: 4, h: 6.3, cx: 0.5, cy: 0.615, bw: 1, bh: 0.68, az: 180 },
    { fov: 17, yaw: 45, pitch: 36, x: 0, y: 1.3, z: 0, w: 7, h: 6.2, cx: 0.55, cy: 0.37, bw: 1, bh: 0.56, az: 70 },
    { fov: 20, yaw: 90, pitch: 1.2, x: -1.39, y: 1.63, z: 0.97, w: 2.7, h: 0.9, cx: 0.5, cy: 0.4, bw: 0.96, bh: 0.5, az: 58 },
    { fov: 21, yaw: 158, pitch: 6, x: -0.1, y: 1.2, z: 0, w: 4.45, h: 3.1, cx: 0.5, cy: 0.43, bw: 0.97, bh: 0.36, az: 84 },
  ],
};

/** A point of the jeepney, in metres from its middle on the ground: along it, up, and to the kerb. */
export type Point = readonly [x: number, y: number, z: number];

/** The shots for the window as it is now. */
export function shots(): readonly Shot[] {
  return cameras[wide.matches ? 'wide' : 'tall'];
}

/** The three windows that hold the projects: where their middles are along the jeepney. */
export const BAYS = [-2.255, -1.39, -0.53] as const;

/**
 * On a tall screen the camera goes close to one project at a time. `cy`: where that window sits on
 * the screen, as a share of its height. `projects/fit.ts` fits it to the text.
 */
export const closeUp = { cy: 0.4 };

/**
 * The fare is filmed in three shots: beside the passenger who pays, up front with the driver, then
 * the whole cabin while the change comes back. These are the first two.
 */
const FARE_SHOTS = {
  wide: [
    { yaw: 112, pitch: 30, x: -1.75, y: 1.35, w: 3.7, h: 3.2 },
    { yaw: 16, pitch: 38, x: 0.4, y: 1.54, w: 3.9, h: 3.6 },
  ],
  tall: [
    { yaw: 104, pitch: 34, x: -1.7, y: 1.35, w: 3.5, h: 3 },
    { yaw: 22, pitch: 40, x: 0.5, y: 1.22, w: 3.9, h: 4.8 },
  ],
} as const;

/** The shot that lies the share `k` of the way from one to another. */
function blend(a: Shot, b: Shot, k: number): Shot {
  if (k <= 0) {
    return a;
  }
  if (k >= 1) {
    return b;
  }
  const mixed = { ...a };
  for (const key of Object.keys(a) as (keyof Shot)[]) {
    mixed[key] = lerp(a[key], b[key], k);
  }
  return mixed;
}

function fareShot(whole: Shot): Shot {
  const [payer, driver] = FARE_SHOTS[wide.matches ? 'wide' : 'tall'];
  const d = through(1);
  const k = smoothstep(0.04, 0.46, d);
  const shot = { ...blend({ ...whole, ...payer }, { ...whole, ...driver }, k) };
  // Half way round it stays back with the coin, or further off on a phone, so that the jeepney
  // never touches the text.
  const halfWay = Math.sin(Math.PI * k);
  if (wide.matches) {
    shot.x = lerp(payer.x, driver.x, k ** 2.2);
    shot.w += 0.65 * halfWay;
  } else {
    shot.h += 1.1 * halfWay;
  }
  return blend(shot, whole, glide(smoothstep(0.6, 0.97, d)));
}

/** Wide in the bends, close at the arches. */
function roadShot(shot: Shot): Shot {
  const d = through(3);
  const [first, , , , last] = STOPS;
  const far =
    d > first.scroll && d < last.scroll
      ? 1 + 0.13 * (1 - Math.cos((2 * Math.PI * (d - first.scroll)) / LEG))
      : 1;
  const sway = (wide.matches ? 0.06 : 0.1) * Math.sin(roadAt(distanceDriven()).heading);
  return { ...shot, w: shot.w * far, h: shot.h * far, cx: shot.cx - sway };
}

/** On a tall screen the camera goes from window to window. */
function projectShot(shot: Shot): Shot {
  if (wide.matches) {
    return shot;
  }
  const d = through(4);
  const bay = (i: number): Shot => ({ ...shot, x: BAYS[i], w: 0.9, bw: 0.92, cy: closeUp.cy });
  const first = blend(shot, bay(0), glide(smoothstep(0.1, 0.26, d)));
  const second = blend(first, bay(1), glide(smoothstep(0.42, 0.52, d)));
  return blend(second, bay(2), glide(smoothstep(0.68, 0.78, d)));
}

/** The shot for the current scroll position: that of one section, blended into the next. */
export function currentShot(): Shot {
  const all = shots();
  const later = [fareShot(all[1]), all[2], roadShot(all[3]), projectShot(all[4]), all[5]];
  return later.reduce(
    (shot, next, i) =>
      blend(shot, next, glide(i === 1 ? smoothstep(0.05, 0.95, changeOf(i)) : changeOf(i))),
    all[0],
  );
}

/** How far the camera stands back so that the subject fills its part of the screen. */
export function cameraDistance(shot: Shot): number {
  const t = Math.tan(rad(shot.fov / 2));
  return Math.max(
    shot.h / 2 / (t * shot.bh),
    shot.w / 2 / (((t * layout.width) / layout.height) * shot.bw),
  );
}

/** From nearer to the ground than this, in degrees, the camera would look under the jeepney. */
const LOWEST = 0.5;

/** Where a point of the jeepney is on the screen in a shot, in pixels, while the pointer rests. */
export function onScreen(
  shot: Shot,
  [px, py, pz]: Point,
): { readonly x: number; readonly y: number } {
  const yaw = rad(shot.yaw);
  const pitch = rad(Math.max(LOWEST, shot.pitch));
  const [x, y, z] = [px - shot.x, py - shot.y, pz - shot.z];
  /** How far it is in front of the point that the camera looks at, towards the camera. */
  const ahead = x * Math.cos(yaw) + z * Math.sin(yaw);
  const depth = cameraDistance(shot) - ahead * Math.cos(pitch) - y * Math.sin(pitch);
  const scale = layout.height / 2 / Math.tan(rad(shot.fov / 2)) / depth;
  return {
    x: shot.cx * layout.width + scale * (x * Math.sin(yaw) - z * Math.cos(yaw)),
    y: shot.cy * layout.height - scale * (y * Math.cos(pitch) - ahead * Math.sin(pitch)),
  };
}

/** Points the camera. `mx`, `my`: where the pointer is, from -1 to 1. */
export function aimCamera(camera: PerspectiveCamera, f: Frame, mx: number, my: number): void {
  const { shot, watched, x1, x2, x3, x4 } = f;
  /** The pointer moves the camera a little, except where it would blur the reading. */
  const free = 1 - smoothstep(0.3, 1, Math.max(x1 * (1 - x2), x3 * (1 - x4)));
  const yaw = rad(shot.yaw + mx * 5 * free - f.turn * (1 - smoothstep(0, 0.3, f.x0)));
  const pitch = rad(clamp(shot.pitch + my * 2.4 * free, LOWEST, 90));
  const distance = cameraDistance(shot);

  // At the end the jeepney pulls away, then the camera catches up as it brakes.
  const behind = 1.5 * smoothstep(0.12, 0.42, x4) * (1 - smoothstep(0.46, 0.86, x4));
  const x = watched.x + shot.x - behind;
  const z = watched.z + shot.z;

  camera.fov = shot.fov;
  camera.aspect = layout.width / layout.height;
  camera.near = Math.max(0.4, distance - 24);
  camera.far = distance + 60;
  camera.position.set(
    x + Math.cos(yaw) * Math.cos(pitch) * distance,
    shot.y + Math.sin(pitch) * distance,
    z + Math.sin(yaw) * Math.cos(pitch) * distance,
  );
  camera.up.set(
    -Math.cos(yaw) * Math.sin(pitch),
    Math.cos(pitch),
    -Math.sin(yaw) * Math.sin(pitch),
  );
  camera.lookAt(x, shot.y, z);
  camera.setViewOffset(
    layout.width,
    layout.height,
    -(shot.cx - 0.5) * layout.width,
    -(shot.cy - 0.5) * layout.height,
    layout.width,
    layout.tallHeight,
  );
  camera.updateMatrixWorld();
}

/**
 * Fits the shots to the text, which decides how much room the jeepney has.
 * `tallestJob`, `cardHeight`: the heights of the tallest job card and of a project card.
 */
export function fitCameras(page: Page, tallestJob: number, cardHeight: number): void {
  if (wide.matches) {
    fitWide(page);
  } else {
    fitTall(page, tallestJob, cardHeight);
  }
}

function fitWide(page: Page): void {
  const { width: vw, height: vh } = layout;
  const hero = cameras.wide[0];
  const { scale, x, y, beside } = parkingPlace(page.sections[0]);
  Object.assign(hero, { cx: x / vw, cy: y / vh });
  if (beside) {
    Object.assign(hero, { fov: 21, pitch: 3.5, bw: 0.615, bh: 0.56 });
  } else {
    // The camera is always 11.2 metres away, so the jeepney looks the same in every window.
    const fov = (2 * Math.atan(vh / (22.4 * scale)) * 180) / Math.PI;
    Object.assign(hero, { fov, pitch: 2, bw: (5.2 * scale) / vw, bh: 0.95 });
  }
  // The roof always covers the feet of PARA PO by the same amount.
  const word = capHeight(page.sections[5]);
  cameras.wide[5].cy = Math.min(0.7, (58 + 1.094 * word) / vh + 0.198);
}

/** On a tall screen the jeepney gets the space that the text leaves free. */
function fitTall(page: Page, tallestJob: number, cardHeight: number): void {
  const { width: vw, height: vh } = layout;
  const all = cameras.tall;
  /** Fits a subject of `w` by `h` metres between two heights on the screen. */
  const between = (shot: Shot, from: number, to: number, w: number, h: number) =>
    Object.assign(shot, {
      cy: (from + to) / 2 / vh,
      bh: Math.max(80, to - from) / vh,
      w,
      h,
      bw: 0.97,
    });
  const textTop = (i: number) => vh - paddingBelow(page, i) - copyHeight(page, i);
  const [, work, , , , contact] = page.sections;

  const { space } = parkingPlace(page.sections[0]);
  between(all[0], space.from, space.to, 4.78, 2.85);
  all[0].x = 0.16;

  between(all[1], 58 + capHeight(work) * 0.55, textTop(1) + 4, 6.1, 5);

  const belowText =
    parseFloat(getComputedStyle(page.fronts[2]).paddingTop) + copyHeight(page, 2) + 16;
  between(all[2], belowText, vh - 16, (1.95 * vw) / (vw - 252), 6.35);
  // The longest tool name is on the left.
  Object.assign(all[2], { bw: 1, cx: 0.5 + 14 / vw });

  const top = 62;
  const bottom = vh - paddingBelow(page, 3) - tallestJob + 24;
  between(all[3], top, bottom, 7.3, 7.1);
  all[3].cy += (0.85 * Math.min((bottom - top) / 7.1, (vw * 0.97) / 7.3)) / vh;

  between(all[5], 58 + capHeight(contact) * 0.84, textTop(5) - 6, 4.35, 2.85);

  const from = copyHeight(page, 4);
  const to = vh - paddingBelow(page, 4) - cardHeight;
  all[4].cy = (from + to) / 2 / vh + 0.01;
}
