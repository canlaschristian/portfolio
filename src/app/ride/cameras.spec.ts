import { PerspectiveCamera, Vector3 } from 'three';
import { WIDE } from '../shared/media';
import { useMedia } from '../../testing/fake-media';
import { aimCamera, cameras, onScreen } from './cameras';
import { layout } from './layout';
import type { Frame, Shot } from './types';

describe('onScreen', () => {
  /** What Three.js itself makes of it, with the camera of the ride. */
  function drawnAt(shot: Shot, point: readonly [number, number, number]): Vector3 {
    const camera = new PerspectiveCamera();
    const f = { shot, watched: { x: 0, z: 0, heading: 0 }, x0: 0, x1: 0, x2: 0, x3: 0, x4: 0 };
    aimCamera(camera, { ...f, turn: 0 } as Frame, 0, 0);
    camera.updateProjectionMatrix();
    return new Vector3(...point).project(camera);
  }

  it('finds a point of the jeepney where the camera shows it', () => {
    useMedia(WIDE);
    Object.assign(layout, { width: 1425, height: 860, tallHeight: 900 });
    const seen: number[] = [];
    const drawn: number[] = [];

    for (const shot of [cameras.wide[0], cameras.tall[0], cameras.wide[5], cameras.wide[4]]) {
      for (const point of [
        [0, 1.2, 0],
        [3.05, 2.42, 1],
        [-2.9, 0.02, -1],
      ] as const) {
        const { x, y } = onScreen(shot, point);
        const ndc = drawnAt(shot, point);
        seen.push(x, y);
        drawn.push(((ndc.x + 1) / 2) * layout.width, ((1 - ndc.y) / 2) * layout.tallHeight);
      }
    }

    seen.forEach((pixels, i) => expect(pixels).toBeCloseTo(drawn[i], 6));
  });
});
