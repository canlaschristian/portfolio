import { basket } from './basket';
import { crate } from './crate';
import { SHARED } from './materials';
import { mat } from './mat';
import { parcel } from './parcel';
import type { Surface } from './sheet';
import { suitcase } from './suitcase';
import type { Piece } from './workshop';

/** A piece and its place on the rack. */
export interface PlacedPiece {
  readonly piece: Piece;
  /** Where it stands, in metres along the jeepney and across it, and how far it is turned. */
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  /**
   * How long before the stop it starts to fall, as a share of the section's scroll. If it was any
   * sooner, its place on the rack would still be under the arch.
   */
  readonly from: number;
}

/** The load in the order of the jobs, from the front of the rack to the back. */
export const PIECES: readonly PlacedPiece[] = [
  { piece: suitcase, x: 0.7, z: 0, turn: 0, from: 0.036 },
  { piece: parcel, x: -0.02, z: 0.03, turn: 0.035, from: 0.046 },
  { piece: basket, x: -0.79, z: -0.03, turn: 0, from: 0.046 },
  { piece: crate, x: -1.56, z: 0, turn: -0.02, from: 0.046 },
  { piece: mat, x: -2.17, z: 0, turn: 0.015, from: 0.042 },
];

/** Everything that is painted on them. */
export const SURFACES: readonly Surface[] = [
  ...PIECES.flatMap(({ piece }) => piece.surfaces),
  ...SHARED,
];
