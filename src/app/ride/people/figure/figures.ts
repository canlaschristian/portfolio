import {
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  RGBADepthPacking,
} from 'three';
import type { Stage } from '../../types';
import { wardrobe } from '../wardrobe/wardrobe';
import { GARMENTS, Garment, HAIRCUTS, Look, SLOTS } from './look';
import { bendable } from './shader';
import { skeletonOf } from './skeleton';
import type { Stance } from './stance';
import { makeTable } from './table';

/*
 * Draws a number of people in a handful of drawing calls.
 *
 * Everybody is put together from the same few shapes. The graphics card draws a shape in one go for
 * all who wear it ("instancing"): it goes through the shape once for each of them, and looks up in
 * the table where their bones are and which colours they wear. One person is one row of that table;
 * see `table.ts`.
 */

export interface Figures {
  readonly group: Group;
  /** Shows a person in a pose. Call it in every frame for everybody who is in the scene. */
  show(person: number, stance: Stance): void;
  /** Ends the frame: whoever was not shown in it is not drawn. */
  done(): void;
}

const HAIR: ReadonlySet<Garment> = new Set(HAIRCUTS);

/** The person with the number 0 gets the first look, and so on. */
export function figures(looks: readonly Look[], { matte }: Stage): Figures {
  const table = makeTable(looks.length);
  looks.forEach(({ colours }, person) => {
    for (const slot of SLOTS) {
      const colour = colours[slot];
      if (colour) {
        table.setColour(person, slot, colour);
      }
    }
  });

  const cloth = bendable(matte('#ffffff', { envMapIntensity: 0.4 }), table.texture);
  /** What the sun sees when it finds out where the shadows are. It has to bend in the same way. */
  const shade = bendable(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), table.texture);

  const group = new Group();
  const shapes = wardrobe();
  const pieces = GARMENTS.map((garment) => {
    /** The rows of those who wear this. */
    const rows = new InstancedBufferAttribute(new Float32Array(looks.length), 1);
    const geometry = instanced(shapes[garment], rows);
    const mesh = new Mesh(geometry, cloth);
    mesh.receiveShadow = true;
    mesh.castShadow = !HAIR.has(garment); // A head has nearly the same shadow without its hair.
    mesh.customDepthMaterial = shade;
    mesh.frustumCulled = false; // Three.js cannot know where the bones take it: always draw it.
    group.add(mesh);
    return { garment, rows, geometry, mesh };
  });

  const shown = new Set<number>();
  return {
    group,
    show(person, stance) {
      shown.add(person);
      table.setSeen(person, stance.seen);
      for (const [bone, matrix] of skeletonOf(stance, looks[person])) {
        table.setBone(person, bone, matrix);
      }
    },
    done() {
      for (const { garment, rows, geometry, mesh } of pieces) {
        const wearers = [...shown].filter((person) => looks[person].wears.includes(garment));
        rows.array.set(wearers);
        rows.needsUpdate = true;
        geometry.instanceCount = wearers.length;
        mesh.visible = wearers.length > 0;
      }
      shown.clear();
      table.texture.needsUpdate = true;
    },
  };
}

/** A shape that is drawn several times in one go, for a different row of the table each time. */
function instanced(shape: BufferGeometry, rows: InstancedBufferAttribute): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(shape.index);
  for (const [name, attribute] of Object.entries(shape.attributes)) {
    geometry.setAttribute(name, attribute);
  }
  geometry.setAttribute('aWho', rows);
  return geometry;
}
