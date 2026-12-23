import {
  AdditiveBlending,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type MeshBasicMaterialParameters,
} from 'three';
import { FRONT_AXLE, REAR_AXLE, WHEEL_Z } from '../jeepney/dimensions';
import { bump, clamp, lerp, smoothstep } from '../maths';
import type { Frame, Jeepney } from '../types';
import { OVERLAY } from './glow';

/*
 * Shade and light that lie on the ground round the jeepney, as two sheets with a picture on them.
 * The pictures are worked out point by point, because Safari cannot blur what is drawn on a canvas.
 */

/** Red, green, blue, and how strongly the ground is covered with it, each from 0 to 1. */
type Tint = readonly [red: number, green: number, blue: number, strength: number];

interface Sheet {
  /** Its size in metres, along the jeepney and across it. */
  readonly length: number;
  readonly width: number;
  /** How far its middle lies in front of the middle of the jeepney. */
  readonly ahead: number;
  /** The number of points along it. */
  readonly points: number;
  /** The colour of the point `x` metres in front of the middle, and `z` metres to its right. */
  readonly tint: (x: number, z: number) => Tint;
}

export function groundLight({ root }: Jeepney): { update(f: Frame): void } {
  // They lie a few millimetres above each other. `renderOrder` tells which one is drawn first: the
  // shadows of the sun are 1, then comes the shade, then the light, and then the lamps themselves.
  const shade = lay({ length: 8.6, width: 4.4, ahead: 0, points: 256, tint: shadeAt });
  shade.position.y = 0.03;
  shade.renderOrder = 2;

  const pool = lay(
    { length: 20, width: 10, ahead: 1.5, points: 420, tint: lampLightAt },
    { blending: AdditiveBlending, opacity: 0 },
  );
  pool.position.y = 0.035;
  pool.renderOrder = 3;

  root.add(shade, pool);
  return {
    update({ night }) {
      pool.visible = night > 0;
      pool.material.opacity = night;
    },
  };
}

/** The shade under the jeepney: soft under the body, and deep round the tyres. */
function shadeAt(x: number, z: number): Tint {
  const side = Math.abs(z);
  const along = Math.max(Math.abs(x + 0.02) - 2.35, 0);
  const across = Math.max(side - 0.3, 0);
  const body = 0.62 * Math.exp(-(along * along * 3.4 + across * across * 2.9));
  let tyres = 0;
  for (const axle of [FRONT_AXLE, REAR_AXLE]) {
    tyres += 0.75 * Math.exp(-(((x - axle) / 0.3) ** 4) - ((side - WHEEL_Z) / 0.16) ** 4);
  }
  return [0.027, 0.027, 0.06, 1 - (1 - body) * (1 - tyres)];
}

/**
 * The light at night: a soft pool round the jeepney, redder at the back, and two beams ahead. The
 * pool lies on the near side only: the text stands on the far side and must keep its contrast.
 */
export function lampLightAt(x: number, z: number): Tint {
  /** Metres to the body of the jeepney. */
  const away = Math.hypot(Math.max(Math.abs(x + 0.05) - 2.75, 0), Math.max(Math.abs(z) - 0.9, 0));
  const pool = 0.36 * smoothstep(0, 0.5, away) * bump(away, 1.35) * smoothstep(-1.3, 0.5, z);
  /** How much of the pool comes from the rear lights. */
  const red = smoothstep(-2.1, -3.3, x) * bump(z, 1.5);

  const ahead = x - 2.9;
  const spread = 0.4 + 0.15 * Math.max(ahead, 0);
  const beams =
    0.5 *
    smoothstep(0, 2.8, ahead) *
    smoothstep(8, 2.6, ahead) *
    (bump(z - 0.6, spread) + bump(z + 0.6, spread));

  const r = pool * lerp(0.5, 1, red) + 0.46 * beams;
  const g = pool * lerp(0.72, 0.14, red) + 0.62 * beams;
  const b = pool * lerp(0.74, 0.34, red) + 0.5 * beams;
  // The colour as bright as it can be, and the strength apart from it.
  const strength = Math.max(r, g, b, 0.0001);
  return [r / strength, g / strength, b / strength, Math.min(strength, 0.8)];
}

/** Lays a sheet flat on the ground. */
function lay(
  sheet: Sheet,
  options?: MeshBasicMaterialParameters,
): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const { length, width, ahead } = sheet;
  return new Mesh(
    new PlaneGeometry(length, width).rotateX(-Math.PI / 2).translate(ahead, 0, 0),
    new MeshBasicMaterial({ ...OVERLAY, map: pictureOf(sheet), ...options }),
  );
}

/** Works out the colour of every point of a sheet, row by row, beginning on the near side. */
function pictureOf({ length, width, ahead, points, tint }: Sheet): DataTexture {
  const rows = Math.round((points * width) / length);
  const pixels = new Uint8Array(points * rows * 4);
  let i = 0;
  for (let row = 0; row < rows; row++) {
    const z = (0.5 - (row + 0.5) / rows) * width;
    for (let column = 0; column < points; column++) {
      const x = ahead + ((column + 0.5) / points - 0.5) * length;
      for (const value of tint(x, z)) {
        pixels[i++] = clamp(value) * 255 + 0.5;
      }
    }
  }

  const picture = new DataTexture(pixels, points, rows);
  picture.colorSpace = SRGBColorSpace;
  picture.magFilter = LinearFilter;
  picture.minFilter = LinearFilter;
  picture.needsUpdate = true;
  return picture;
}
