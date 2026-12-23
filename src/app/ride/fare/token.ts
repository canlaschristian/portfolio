import { CylinderGeometry, Mesh, Vector3 } from 'three';
import { rad } from '../maths';
import { wide } from '../media';
import { Painter, SIGN_FONT, paintedTexture } from '../painting';
import { COIN } from '../people/fare-way';
import type { Shot, Stage } from '../types';

export interface TokenLook {
  readonly radius: number;
  /** What it says on both faces. */
  readonly mark: string;
  readonly metal: string;
  /** The colour of the mark and of the ring round it. */
  readonly ink: string;
}

export interface Token {
  readonly mesh: Mesh;
  /**
   * Stands the token on the hand that holds it, with its face to the camera.
   * `place`: where the fare is. `k`: how far it has grown out of the hand, from 0 to 1.
   * `aside`, `up`: how far it is next to that place, as the camera sees it.
   */
  show(place: Vector3, shot: Shot, k: number, aside?: number, up?: number): void;
}

/** A coin: the one that pays, or one of the change. */
export function token(stage: Stage, look: TokenLook): Token {
  const { radius, metal } = look;
  const rim = stage.matte(metal, { metalness: 0.75, roughness: 0.28, envMapIntensity: 1.1 });
  /** `turn`: so that the mark is upright on that side. */
  const face = (turn: number) => {
    const picture = paintedTexture(1, 1, facePainter(look), 256);
    picture.center.set(0.5, 0.5);
    picture.rotation = turn;
    return stage.matte('#ffffff', { map: picture, metalness: 0.35, roughness: 0.34 });
  };
  const shape = new CylinderGeometry(radius, radius, radius * 0.17, 40).rotateZ(-Math.PI / 2);
  const mesh = new Mesh(shape, [rim, face(Math.PI), face(0)]);
  mesh.castShadow = true;
  mesh.rotation.order = 'YZX';

  return {
    mesh,
    show(place, shot, k, aside = 0, up = 0) {
      mesh.visible = k > 0.01;
      if (!mesh.visible) {
        return;
      }
      const size = wide.matches ? 1 : 1.15;
      const yaw = rad(shot.yaw);
      const shift = aside * k;
      mesh.scale.setScalar(k * size);
      mesh.position.set(
        place.x + Math.sin(yaw) * shift,
        // `place` is the middle of the coin that pays, so the hand is the radius of that coin lower.
        place.y + ((radius * size + up) * k - COIN),
        place.z - Math.cos(yaw) * shift,
      );
      mesh.rotation.set(0, -yaw, rad(shot.pitch) * 0.7);
    },
  };
}

function facePainter({ mark, metal, ink }: TokenLook): Painter {
  return (g, size) => {
    const middle = size / 2;
    g.fillStyle = metal;
    g.fillRect(0, 0, size, size);
    g.strokeStyle = ink;
    g.lineWidth = size * 0.035;
    g.beginPath();
    g.arc(middle, middle, size * 0.41, 0, 2 * Math.PI);
    g.stroke();
    g.fillStyle = ink;
    g.font = `900 ${size * 0.5}px ${SIGN_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(mark, middle, middle);
  };
}
