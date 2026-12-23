import { BufferGeometry, Group } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DECK } from '../jeepney/dimensions';
import { STOPS } from '../route';
import { nextTask } from '../three-helpers';
import type { Frame, Jeepney, Stage } from '../types';
import { landingAt, progress } from './landing';
import { PIECES, SURFACES } from './pieces';
import { Sheet, layOut } from './sheet';
import { workshop } from './workshop';

/*
 * The load on the roof rack. Every job adds one piece: it drops the last metre onto the deck as the
 * jeepney comes to that stop, and stays for the rest of the ride.
 *
 * The words on the pieces are in `words.ts`, their places in `pieces.ts`, and each piece has a file
 * of its own, such as `suitcase.ts`.
 *
 * All of them are painted on one canvas and stand in one geometry, a long list of triangles. So the
 * load takes one drawing call, and one more while a piece is in the air.
 */

/** A piece that has its place in the shared list. */
interface LoadedPiece {
  readonly x: number;
  readonly z: number;
  /** When the jeepney stands at the stop of this job, and how long before that the piece falls. */
  readonly stop: number;
  readonly from: number;
  /** Where the corners of its triangles start in the list, where those of its ropes do, and the end. */
  readonly start: number;
  readonly ropes: number;
  readonly end: number;
}

/** In front of this point on the rack a landing pushes the nose down, and behind it the tail. */
const BALANCE = -0.6;

export async function loadCargo(
  stage: Stage,
  { roof, car }: Jeepney,
): Promise<{ update(f: Frame): void }> {
  const sheet = layOut(SURFACES);
  const paint = stage.matte('#ffffff', { map: sheet.paint(), roughness: 0.72 });
  await nextTask();

  const { geometry, load } = await loadPieces(sheet);
  const standing = stage.solid(geometry, paint);
  const falling = stage.solid(sameTriangles(geometry), paint);
  /** Turns and grows the falling piece round its own foot. */
  const pivot = new Group();
  pivot.add(falling);
  roof.add(standing, pivot);

  /** `k`: how far the piece has come down, from 0 to 1. */
  function showFalling({ x, z, start, ropes, end }: LoadedPiece, k: number): void {
    const { height, tilt, size, tied, push } = landingAt(k);
    pivot.visible = true;
    pivot.position.set(x, DECK + height, z);
    pivot.rotation.set(0.1 * tilt, 0.35 * tilt, 0.06 * tilt);
    pivot.scale.setScalar(size);
    // In the list the piece stands at its place on the rack already. This takes it to the pivot.
    falling.position.set(-x, -DECK, -z);
    falling.geometry.setDrawRange(start, (tied ? end : ropes) - start);

    car.position.y -= 0.022 * push;
    car.rotation.z -= 0.006 * push * Math.sign(x - BALANCE);
  }

  return {
    /** Pushes the body down from where `pose` in `motion.ts` has put it, so it runs after that. */
    update({ d3 }) {
      let landed = 0;
      pivot.visible = false;
      for (const piece of load) {
        const k = progress(d3, piece.stop, piece.from);
        if (k === 1) {
          landed = piece.end;
        } else if (k > 0) {
          showFalling(piece, k);
        }
      }
      standing.visible = landed > 0;
      standing.geometry.setDrawRange(0, landed);
    },
  };
}

/** Makes all the pieces and joins them in one geometry, each at its place on the rack. */
async function loadPieces(
  sheet: Sheet,
): Promise<{ geometry: BufferGeometry; load: readonly LoadedPiece[] }> {
  const shapes: BufferGeometry[] = [];
  const load: LoadedPiece[] = [];
  let start = 0;
  for (const [i, { piece, x, z, turn, from }] of PIECES.entries()) {
    const parts = piece.build(workshop(sheet, z));
    const body = mergeGeometries(parts.body);
    const shape = mergeGeometries([body, ...parts.ropes]);
    shapes.push(shape.rotateY(turn).translate(x, DECK, z));

    const ropes = start + countCorners(body);
    const end = start + countCorners(shape);
    load.push({ x, z, stop: STOPS[i].scroll, from, start, ropes, end });
    start = end;
    await nextTask();
  }
  return { geometry: mergeGeometries(shapes), load };
}

function countCorners(geometry: BufferGeometry): number {
  return geometry.getAttribute('position').count;
}

/** A second geometry on the same list, which is not copied: it can show another part of it. */
function sameTriangles(geometry: BufferGeometry): BufferGeometry {
  const other = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    other.setAttribute(name, attribute);
  }
  return other;
}
