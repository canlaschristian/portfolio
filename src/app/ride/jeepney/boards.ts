import { Group, Mesh, PlaneGeometry, Texture } from 'three';
import { Painter, drawLettering, paintedTexture } from '../painting';
import { ENAMEL } from '../palette';
import { HALF_WIDTH, REAR_AXLE, WHEEL_Z } from './dimensions';
import { Place, QUARTER_TURN, SIDES } from './kit';
import type { Materials } from './materials';
import { PLAIN, fillBoard, paintEdge, paintStar } from './signwriting';
import { VISOR_LEAN } from './visor';
import { WORDING } from './wording';

/* The boards and plates with something written on them. What it says is in `wording.ts`. */

interface Board {
  /** In metres. */
  readonly width: number;
  readonly height: number;
  readonly picture: Texture;
}

/** Which way a board faces, as a turn round the upright axis. */
const TO_FRONT = QUARTER_TURN;
const TO_BACK = -QUARTER_TURN;
const TO_RIGHT = 0;
const TO_LEFT = Math.PI;

/** The names, the route board and the number plates. */
export function addBoards(body: Group, roof: Group, materials: Materials): void {
  const visor = makeBoard(1.94, 0.32, 460, paintVisor);
  hang(roof, materials, visor, [1.958, 2.083, 0], TO_FRONT).rotateX(-VISOR_LEAN);

  const route = makeBoard(0.8, 0.225, 700, paintRoute);
  hang(body, materials, route, [1.55, 1.485, 0.44], TO_FRONT);

  const rear = makeBoard(1.8, 0.25, 460, paintRear);
  hang(roof, materials, rear, [-2.74, 2.03, 0], TO_BACK);

  const plate = makeBoard(0.42, 0.12, 700, paintPlate);
  hang(body, materials, plate, [3.041, 0.465, 0], TO_FRONT);
  hang(body, materials, plate, [-2.995, 0.4, 0], TO_BACK);
}

/** The badge on the grille, the boards beside the rear door, the mud flaps, the operator's name. */
export function addSmallPrint(body: Group, materials: Materials): void {
  const badge = makeBoard(0.4, 0.085, 700, paintBadge);
  hang(body, materials, badge, [2.7462, 1.125, 0], TO_FRONT);

  const hireLeft = makeBoard(0.43, 0.22, 700, hirePainter(WORDING.hire.left));
  hang(body, materials, hireLeft, [-2.7415, 0.72, -0.67], TO_BACK);
  const hireRight = makeBoard(0.43, 0.22, 700, hirePainter(WORDING.hire.right));
  hang(body, materials, hireRight, [-2.7415, 0.72, 0.67], TO_BACK);

  const flap = makeBoard(0.3, 0.4, 900, paintMudFlap);
  for (const side of SIDES) {
    hang(body, materials, flap, [REAR_AXLE - 0.631, 0.3, side * WHEEL_Z], TO_BACK);
  }

  const operator = makeBoard(0.66, 0.18, 620, paintOperator);
  for (const side of SIDES) {
    const at: Place = [1.14, 0.64, side * (HALF_WIDTH + 0.0225)];
    const stencil = hang(body, materials, operator, at, side > 0 ? TO_RIGHT : TO_LEFT);
    stencil.renderOrder = 1; // it has gaps, so it is drawn after the boards that have none
  }
}

/** `density`: how many pixels the picture has to a metre. Small letters need more. */
function makeBoard(width: number, height: number, density: number, paint: Painter): Board {
  return { width, height, picture: paintedTexture(width, height, paint, density) };
}

function hang(
  group: Group,
  materials: Materials,
  { width, height, picture }: Board,
  at: Place,
  facing: number,
): Mesh {
  const mesh = new Mesh(new PlaneGeometry(width, height), materials.sign(picture));
  mesh.position.set(...at);
  mesh.rotation.set(0, facing, 0);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

const paintVisor: Painter = (g, w, h) => {
  fillBoard(g, w, h, ENAMEL.cobalt);
  paintEdge(g, w, h, ENAMEL.yellow, 0.07, 0.045);
  paintStar(g, h * 0.36, h * 0.5, h * 0.19, ENAMEL.yellow);
  paintStar(g, w - h * 0.36, h * 0.5, h * 0.19, ENAMEL.yellow);
  drawLettering(g, WORDING.visor, w / 2, h * 0.5, h * 0.84, {
    width: w * 0.68,
    split: ENAMEL.yellow,
  });
};

const paintRear: Painter = (g, w, h) => {
  fillBoard(g, w, h, ENAMEL.red);
  paintEdge(g, w, h, ENAMEL.yellow, 0.08, 0.05);
  paintStar(g, h * 0.4, h * 0.5, h * 0.2, ENAMEL.yellow);
  paintStar(g, w - h * 0.4, h * 0.5, h * 0.2, ENAMEL.yellow);
  drawLettering(g, WORDING.rear, w / 2, h * 0.5, h * 0.9, {
    width: w * 0.56,
    shade: ENAMEL.cobalt,
    split: ENAMEL.yellow,
  });
};

const paintRoute: Painter = (g, w, h) => {
  fillBoard(g, w, h, '#fffaf0');
  g.fillStyle = ENAMEL.red;
  g.fillRect(0, h * 0.62, w, h * 0.38);
  drawLettering(g, WORDING.route.ends, w / 2, h * 0.34, h * 0.38, {
    ...PLAIN,
    face: ENAMEL.ink,
    width: w * 0.93,
  });
  drawLettering(g, WORDING.route.via, w / 2, h * 0.82, h * 0.3, { ...PLAIN, face: '#ffffff' });
};

const paintPlate: Painter = (g, w, h) => {
  fillBoard(g, w, h, ENAMEL.yellow);
  paintEdge(g, w, h, ENAMEL.ink, 0.1, 0.06);
  drawLettering(g, WORDING.plate, w / 2, h * 0.55, h * 0.66, { ...PLAIN, face: ENAMEL.ink });
};

const paintBadge: Painter = (g, w, h) => {
  fillBoard(g, w, h, ENAMEL.red);
  drawLettering(g, WORDING.badge, w / 2, h * 0.56, h * 0.98, { ...PLAIN, width: w * 0.8 });
};

function hirePainter(word: string): Painter {
  return (g, w, h) => {
    fillBoard(g, w, h, ENAMEL.yellow);
    paintEdge(g, w, h, ENAMEL.ink, 0.07, 0.035);
    drawLettering(g, word, w / 2, h * 0.55, h * 0.88, {
      ...PLAIN,
      face: ENAMEL.ink,
      width: w * 0.76,
    });
  };
}

const paintMudFlap: Painter = (g, w, h) => {
  const { small, large } = WORDING.mudFlap;
  fillBoard(g, w, h, '#1b1b21');
  g.fillStyle = ENAMEL.red;
  g.fillRect(0, h * 0.93, w, h * 0.07);
  drawLettering(g, small, w / 2, h * 0.43, h * 0.24, { ...PLAIN, width: w * 0.86 });
  drawLettering(g, large, w / 2, h * 0.73, h * 0.42, {
    ...PLAIN,
    face: ENAMEL.yellow,
    width: w * 0.86,
  });
};

const paintOperator: Painter = (g, w, h) => {
  const [name, details] = WORDING.operator;
  const stencil = { ...PLAIN, face: ENAMEL.ink, width: w * 0.96 };
  drawLettering(g, name, w / 2, h * 0.3, h * 0.46, stencil);
  drawLettering(g, details, w / 2, h * 0.76, h * 0.46, stencil);
};
