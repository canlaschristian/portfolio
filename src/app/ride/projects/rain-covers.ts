import { CylinderGeometry, DoubleSide, Mesh, PlaneGeometry } from 'three';
import { BAYS } from '../cameras';
import { HALF_WIDTH } from '../jeepney/dimensions';
import { wide } from '../media';
import { drawLettering, paintedTexture } from '../painting';
import { ENAMEL, PALETTE } from '../palette';
import type { Frame, Jeepney, Stage } from '../types';
import { howFarOpen } from './timing';

/*
 * The rain covers: a sheet of cloth for each of the three windows, which can be rolled up under the
 * roof. A real jeepney has them all along its sides.
 */

/** Painted right across the three covers. It is Filipino for "almost there", or "coming soon". */
const WORDS = 'Malapit na';

/** One cover, and the height of its upper edge, in metres. */
const COVER = { width: 0.83, height: 0.56, top: 1.915 } as const;

/** The three of them side by side, with the posts between them, in metres. */
const ALL_COVERS = 2.58;

const CLOTH = '#fff1cf';

export function rainCovers({ matte, solid }: Stage, { body }: Jeepney): { update(f: Frame): void } {
  const picture = paintedTexture(ALL_COVERS, COVER.height, paintCloth, 760);
  const back = paintedTexture(0.27, COVER.width + 0.01, paintBack, 420);

  const covers = BAYS.map((x, i) => {
    // The same picture for every cover, of which each one shows its own third.
    const map = picture.clone();
    map.needsUpdate = true;
    map.repeat.set(1 / 3, 1);
    map.offset.x = i / 3;

    // The sheet hangs from its upper edge, so that it gets shorter from below. It glows a little,
    // which keeps its colours bright.
    const sheet = new Mesh(
      new PlaneGeometry(COVER.width, COVER.height).translate(0, -COVER.height / 2, 0),
      matte('#ffffff', {
        map,
        roughness: 0.8,
        side: DoubleSide,
        emissiveMap: map,
        emissive: '#ffffff',
        emissiveIntensity: 0.22,
      }),
    );
    sheet.position.set(x, COVER.top, HALF_WIDTH + 0.036);
    sheet.castShadow = true;

    const roll = solid(
      new CylinderGeometry(1, 1, COVER.width + 0.01, 20).rotateZ(Math.PI / 2),
      matte('#ffffff', { map: back, roughness: 0.8 }),
      x,
      COVER.top,
      HALF_WIDTH + 0.04,
    );
    body.add(sheet, roll);

    /** `share`: 0 when the cover is down, 1 when it is rolled up. */
    const open = (share: number) => {
      /** How much of the sheet still hangs: a share of its height, and never quite 0. */
      const hanging = Math.max(0.001, 1 - share);
      sheet.visible = share < 0.995;
      sheet.scale.y = hanging;
      // Only the upper part of the picture shows, so that the letters are not squashed.
      map.repeat.y = hanging;
      map.offset.y = 1 - hanging;

      // The rest is on the roll at the lower edge, which gets thicker and turns on its way up.
      const radius = 0.018 + 0.026 * Math.sqrt(share);
      roll.scale.set(1, radius, radius);
      roll.position.y = COVER.top - COVER.height * hanging;
      roll.rotation.x = -share * 14;
    };
    return { roll, open };
  });

  return {
    update(f) {
      covers.forEach(({ roll, open }, i) => {
        open(howFarOpen(i, f, wide.matches));
        // The rolls show up under the roof just before they come down.
        roll.visible = f.x3 > 0.3;
      });
    },
  };
}

/** The front of the cloth: the words, and a red hem. */
function paintCloth(g: CanvasRenderingContext2D, width: number, height: number): void {
  g.fillStyle = CLOTH;
  g.fillRect(0, 0, width, height);
  g.fillStyle = PALETTE.red;
  g.fillRect(0, height * 0.88, width, height * 0.12);
  drawLettering(g, WORDS, width / 2, height * 0.45, height * 0.8, {
    width: width * 0.9,
    face: ENAMEL.red,
    split: PALETTE.red,
    shade: PALETTE.yellow,
    line: '#7a0d07',
    stroke: 0.04,
  });
}

/**
 * The back of the cloth, which shows once it is rolled up: the turns of the roll, and a red binding
 * at both ends. Across the picture is round the roll, and down is along it.
 */
function paintBack(g: CanvasRenderingContext2D, width: number, height: number): void {
  g.fillStyle = CLOTH;
  g.fillRect(0, 0, width, height);
  for (const x of [0.08, 0.33, 0.58, 0.83]) {
    g.fillStyle = '#8a5a2a55';
    g.fillRect(width * x, 0, width * 0.025, height);
    g.fillStyle = '#ffffff99';
    g.fillRect(width * (x + 0.025), 0, width * 0.04, height);
  }
  const binding = width * 0.17;
  g.fillStyle = PALETTE.red;
  g.fillRect(0, 0, width, binding);
  g.fillRect(0, height - binding, width, binding);
}
