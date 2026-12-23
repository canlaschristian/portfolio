import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { smoothstep } from '../maths';
import { SIGN_FONT, paintedTexture } from '../painting';
import { PALETTE } from '../palette';
import { STOPS, Stop, roadAt } from '../route';
import type { Frame } from '../types';
import { runsAlongZ } from './beside-road';

/* The years, painted on the ground beside the road: one at every stop. */

/** The size of a painted year, in metres. */
export const YEAR = { width: 5.8, height: 3.5 } as const;

/**
 * Where the years lie, in metres from their stops, and their scale. That is where the text leaves
 * room for them, so it depends on the shape of the window and on the direction of the road.
 */
const PLACES = {
  wide: { scale: 0.95, alongX: { x: -1.62, z: -4.05 }, alongZ: { x: -5.3, z: -1.5 } },
  tall: { scale: 0.8, alongX: { x: -1.7, z: -3.7 }, alongZ: { x: -3.9, z: -2.3 } },
} as const;

/** Where the middle of a stop's year lies, and its scale. */
export function placeOfYear(stop: Stop, isWide: boolean): { x: number; z: number; scale: number } {
  const { scale, alongX, alongZ } = PLACES[isWide ? 'wide' : 'tall'];
  const { x, z } = roadAt(stop.at);
  const away = runsAlongZ(stop) ? alongZ : alongX;
  return { x: x + away.x, z: z + away.z, scale };
}

export function paintedYears(): {
  readonly group: Group;
  update(f: Frame): void;
  lay(isWide: boolean): void;
} {
  const years = STOPS.map((stop) => {
    const year = new Mesh(
      // A plane is upright when it is made, so this lays it down.
      new PlaneGeometry(YEAR.width, YEAR.height).rotateX(-Math.PI / 2),
      // No light falls on it, so it has exactly the colour that it is given.
      new MeshBasicMaterial({
        map: digits(stop.year),
        color: PALETTE[stop.text],
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    // It lies lower than the road and the shadows.
    year.position.y = 0.005;
    year.rotation.y = runsAlongZ(stop) ? Math.PI / 2 : 0;
    return year;
  });
  const group = new Group();
  group.add(...years);

  return {
    group,
    update({ x2, x3 }) {
      const opacity = smoothstep(0.3, 0.9, x2) * (1 - smoothstep(0, 0.4, x3));
      for (const { material } of years) {
        material.opacity = opacity;
      }
    },
    lay(isWide) {
      years.forEach((year, i) => {
        const { x, z, scale } = placeOfYear(STOPS[i], isWide);
        year.position.x = x;
        year.position.z = z;
        year.scale.setScalar(scale);
      });
    },
  };
}

/** The digits in white, as large as the picture. The material gives them the colour of the town. */
function digits(year: string): CanvasTexture {
  return paintedTexture(
    YEAR.width,
    YEAR.height,
    (g, width, height) => {
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.font = `900 ${height * 1.22}px ${SIGN_FONT}`;
      const stretch = (width * 0.98) / g.measureText(year).width;
      g.translate(width / 2, height * 0.985);
      g.scale(stretch, 1);
      g.fillText(year, 0, 0);
    },
    150,
  );
}
