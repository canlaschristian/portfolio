import type { Vector3 } from 'three';
import { vec } from '../../three-helpers';
import { BODY, Build, SIGN, Side } from './body';
import type { Limb } from './limb';
import type { Look, Rest } from './look';
import { Hold, RELAXED, Stance, blendHolds } from './stance';
import type { Trunk } from './trunk';

/* What a hand does when it has nothing to do: it hangs, or it rests while somebody sits. */

/** `leg`: the one on the same side. */
export function idleHand(side: Side, look: Look, stance: Stance, trunk: Trunk, leg: Limb): Hold {
  const half = halfOf(side, trunk);
  const hanging = hang(half, look.build, stance.swing * SIGN[side]);
  if (stance.seated <= 0) {
    return hanging;
  }
  return blendHolds(hanging, RESTS[look.rest](half, look, leg), stance.seated);
}

/**
 * One half of the body, to say where its hand is. All of these take the same three numbers: `out`
 * from the middle of the body (so - is towards it), `up`, and `forward`.
 */
interface Half {
  readonly isRight: boolean;
  /** A direction, as the upper body sees it. */
  way(out: number, up: number, forward: number): Vector3;
  /** The place of a point on the hips, and of one on the upper body. */
  onHips(out: number, up: number, forward: number): Vector3;
  onChest(out: number, up: number, forward: number): Vector3;
}

function halfOf(side: Side, { hips, chest, spin }: Trunk): Half {
  const sign = SIGN[side];
  return {
    isRight: side === 'right',
    way: (out, up, forward) =>
      vec(out * sign, up, forward)
        .normalize()
        .applyQuaternion(spin),
    onHips: (out, up, forward) => vec(out * sign, up, forward).applyMatrix4(hips),
    onChest: (out, up, forward) => vec(out * sign, up, forward).applyMatrix4(chest),
  };
}

/** `swing`: how far the arm swings forward. */
function hang({ way, onChest }: Half, build: Build, swing: number): Hold {
  return {
    at: onChest(BODY.shoulder[build] + 0.036, -0.088 + 0.03 * Math.abs(swing), 0.03 + 0.13 * swing),
    fingers: way(-0.06, -1, 0.12 + 0.5 * swing),
    palm: way(-1, 0, 0),
    curl: 0.4,
  };
}

const RESTS: Readonly<Record<Rest, (half: Half, look: Look, leg: Limb) => Hold>> = {
  /** Each hand on its thigh. */
  lap: ({ way }, { size }, { start: hip, joint: knee }) => ({
    at: hip
      .clone()
      .lerp(knee, 0.6)
      .add(vec(0, 0.077 * size, 0)),
    fingers: way(-0.2, -0.12, 1),
    palm: vec(0, -1, 0),
    curl: RELAXED,
  }),

  /** The right hand on the left one. */
  clasp: ({ isRight, way, onHips }) => ({
    at: onHips(0.02, 0.088, 0.165 + (isRight ? 0.012 : 0)),
    fingers: way(-0.8, -0.12, 0.6),
    palm: way(-0.1, -0.9, -0.35),
    curl: RELAXED,
  }),

  /** The phone is in the right hand, and the left one lies under it. */
  phone: ({ isRight, way, onChest }) =>
    isRight
      ? {
          at: onChest(0.02, 0.19, 0.2),
          fingers: way(-0.35, 0.62, 0.7),
          palm: way(-0.55, 0.45, -0.6),
          curl: 0.8,
        }
      : {
          at: onChest(0.02, 0.13, 0.185),
          fingers: way(-0.8, 0.25, 0.5),
          palm: way(-0.2, 0.9, -0.3),
          curl: RELAXED,
        },

  /** Both arms round the rucksack, the right one lower. */
  hug: ({ isRight, way, onChest }) => ({
    at: onChest(0.055, 0.215 - (isRight ? 0.055 : 0), 0.275),
    fingers: way(-1, 0.05, 0.12),
    palm: way(-0.1, 0, -1),
    curl: 0.5,
  }),
};
