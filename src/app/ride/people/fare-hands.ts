import { clamp, smoothstep } from '../maths';
import { vec } from '../three-helpers';
import { COIN, fareWay } from './fare-way';
import type { Side } from './figure/body';
import type { Look } from './figure/look';
import { reachFor } from './figure/reaching';
import { Hold, Stance, blendHolds } from './figure/stance';

/*
 * The hands that pass on the fare. One hand takes the coin from the person before, the other one
 * gives it to the next. The change goes back the same way, and so the same happens in reverse.
 *
 * `u` is how far the fare has come, as `fareWay` counts it: at `turn` it is with the person whose
 * turn it is, half a step earlier or later it is where their hand meets that of a neighbour.
 */

/** The driver is the last one, and puts the fare in the tray, which is at 6. */
export const DRIVERS_TURN = 5;

/** The part that somebody has in passing on the fare. */
interface Part {
  /** When it is their turn: 0 pays, 1 to 4 pass it on, and 5 is the driver. */
  readonly turn: number;
  /** The hand that takes the coin. The other one gives it to the next person. */
  readonly takes: Side;
  /** How far the fare has come. */
  readonly u: number;
  /** Fades all of this in and out, 0 to 1. */
  readonly care: number;
}

/** What one hand does with the coin. */
interface Carry {
  readonly hand: Side;
  /** It goes along with the coin from here to there, and waits at the end. */
  readonly from: number;
  readonly to: number;
  /** Where it meets the hand of the neighbour. The body leans over to that place. */
  readonly meeting: number;
  /** How far the hand and the body follow this, 0 to 1. */
  readonly k: number;
  readonly lean: number;
}

/** Lets somebody pass on the fare when it is their turn. */
export function passFare(stance: Stance, look: Look, { turn, takes, u, care }: Part): void {
  const gives = takes === 'left' ? 'right' : 'left';
  if (turn > 0) {
    carry(stance, look, taking(turn, u, takes), u, care);
  }
  if (turn < DRIVERS_TURN) {
    carry(stance, look, giving(turn, u, gives), u, care);
  }
}

/** Leaning over to the person before, taking the coin, and sitting up again with it. */
function taking(turn: number, u: number, hand: Side): Carry {
  const isDriver = turn === DRIVERS_TURN;
  const comes = smoothstep(turn - 0.94, turn - 0.56, u);
  const sitsUp = smoothstep(turn - 0.44, turn - 0.02, u);
  const letsGo = isDriver ? 0 : smoothstep(turn + 0.06, turn + 0.44, u);
  return {
    hand,
    from: turn - 0.5,
    to: isDriver ? 6 : turn,
    meeting: turn - 0.5,
    k: comes * (1 - letsGo),
    lean: comes * (1 - sitsUp),
  };
}

/** Getting the coin from the other hand, and leaning over to the next person with it. */
function giving(turn: number, u: number, hand: Side): Carry {
  const isPayer = turn === 0;
  const takesOver = isPayer ? 1 : smoothstep(turn - 0.44, turn - 0.06, u);
  const leansOver = smoothstep(turn + 0.02, turn + 0.44, u);
  const stays = 1 - smoothstep(turn + 0.56, turn + 0.94, u);
  return {
    hand,
    from: turn,
    to: turn + 0.5,
    meeting: turn + 0.5,
    k: stays * takesOver,
    lean: stays * leansOver,
  };
}

function carry(stance: Stance, look: Look, task: Carry, u: number, care: number): void {
  const { hand, from, to, meeting, lean } = task;
  const k = task.k * care;
  if (k <= 0) {
    return;
  }
  const hold = under(stance, clamp(u, from, to));
  // A hand that has something to do already, as the driver's at the wheel, comes from there.
  const busy = stance.hands[hand];
  stance.hands[hand] = busy ? { ...blendHolds(busy, hold, k), k: 1 } : { ...hold, k };
  reachFor(stance, look, hand, under(stance, meeting), lean * care);
}

/** A flat hand under the coin, when that has come as far as `u`. */
function under(stance: Stance, u: number): Hold {
  const coin = fareWay(u);
  const away = vec(coin.x - stance.hips.x, 0, coin.z - stance.hips.z).normalize();
  const fingers = away.setY(0.12).normalize();
  // It stands on the fingers, so the palm is below it and a little nearer to the body.
  return {
    at: coin.addScaledVector(fingers, -0.055).add(vec(0, -COIN - 0.008, 0)),
    fingers,
    palm: vec(0, 1, 0),
    curl: 0.15,
  };
}
