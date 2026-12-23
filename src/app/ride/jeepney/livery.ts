import { Group, Mesh, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Painter, drawLettering, paintedTexture } from '../painting';
import { ENAMEL } from '../palette';
import type { Jeepney, PaintedMesh } from '../types';
import { HALF_WIDTH } from './dimensions';
import { SIDES } from './kit';
import type { Materials } from './materials';
import { PANEL, sidePanelPainter } from './side-panel';
import { PLAIN, paintStar } from './signwriting';
import { WORDING } from './wording';

/* What is painted on both sides of the jeepney: the band with the stops, the name, the panel. */

/** A picture that is on both sides of the jeepney. In metres. */
interface Painting {
  readonly width: number;
  readonly height: number;
  /** Where its middle is. */
  readonly x: number;
  readonly y: number;
  /** How far it stands out from the side. Of two pictures in one place, the outer one is seen. */
  readonly out: number;
  /** How many pixels it has to a metre. */
  readonly density: number;
  readonly paint: Painter;
  /**
   * Turns the picture round on the left-hand side, so that it runs to the front there too. Not for
   * words: nobody could read them.
   */
  readonly mirrored?: boolean;
}

/** The yellow band under the roof. */
const BAND = { width: 4.3, height: 0.22, x: -0.6, y: 2.026, density: 420 } as const;

/** From one stop to the next, as a share of the length of the band. */
const STOP_DISTANCE = 0.247;

/** `relief`: the light and shadow of the pressed steel, which shows through the paint. */
export function paintSides(
  body: Group,
  roof: Group,
  materials: Materials,
  relief: HTMLCanvasElement,
): Jeepney['painted'] {
  const band = addPainting(roof, materials, { ...BAND, out: 0.02, paint: paintBand });

  // Where the stops should not be the loudest thing, the same words are laid over them in yellow.
  const hush = addPainting(roof, materials, {
    ...BAND,
    out: 0.0215,
    paint: stopsPainter(ENAMEL.yellow),
  });
  hush.visible = false;

  const name = addPainting(body, materials, {
    width: 1.18,
    height: 0.3,
    x: 0.1,
    y: 0.73,
    out: 0.0095,
    density: 500,
    paint: paintName,
  });

  const side = addPainting(body, materials, {
    width: PANEL.width,
    height: PANEL.height,
    x: PANEL.x + PANEL.width / 2,
    y: PANEL.y + PANEL.height / 2,
    out: 0.008,
    density: 500,
    paint: sidePanelPainter(relief),
    mirrored: true,
  });

  return { band, hush, name, side };
}

/** Both sides together are one mesh, with one picture. */
function addPainting(group: Group, materials: Materials, painting: Painting): PaintedMesh {
  const { width, height, x, y, out, density, paint, mirrored } = painting;
  const picture = paintedTexture(width, height, paint, density);
  const sheets = SIDES.map((side) => {
    const sheet = new PlaneGeometry(width, height);
    if (side < 0 && mirrored) {
      mirror(sheet);
    }
    return sheet.rotateY(side > 0 ? 0 : Math.PI).translate(x, y, side * (HALF_WIDTH + out));
  });

  const mesh = new Mesh(mergeGeometries(sheets), materials.sign(picture));
  mesh.receiveShadow = true;
  mesh.renderOrder = 1; // it has gaps, so it is drawn after the boards that have none
  group.add(mesh);
  return mesh;
}

/** Swaps left and right in the picture on a sheet. */
function mirror(sheet: PlaneGeometry): void {
  const uv = sheet.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
}

const paintBand: Painter = (g, w, h) => {
  g.fillStyle = ENAMEL.yellow;
  g.fillRect(0, h * 0.1, w, h * 0.8);
  g.fillStyle = ENAMEL.red;
  g.fillRect(0, h * 0.1, w, h * 0.05);
  g.fillRect(0, h * 0.85, w, h * 0.05);
  stopsPainter(ENAMEL.ink)(g, w, h);
  // A star half way between two stops.
  for (let i = 1; i < WORDING.stops.length; i++) {
    paintStar(g, w * (0.0065 + i * STOP_DISTANCE), h * 0.5, h * 0.19, ENAMEL.red);
  }
};

function stopsPainter(face: string): Painter {
  return (g, w, h) => {
    WORDING.stops.forEach((stop, i) => {
      drawLettering(g, stop, w * (0.13 + i * STOP_DISTANCE), h * 0.54, h * 0.74, {
        ...PLAIN,
        face,
        width: h * 0.52 * stop.length,
      });
    });
  };
}

const paintName: Painter = (g, w, h) => {
  drawLettering(g, WORDING.side, w * 0.5, h * 0.46, h * 0.84, {
    width: w * 0.93,
    face: ENAMEL.cream,
    shade: ENAMEL.cobalt,
  });
};
