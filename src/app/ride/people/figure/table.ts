import { Color, ColorRepresentation, DataTexture, FloatType, Matrix4, RGBAFormat } from 'three';
import { BONES, Bone } from './body';
import { ROUGHNESS, SLOTS, Slot } from './look';

/*
 * The table that the graphics card reads: one person is one row. A row has
 *
 *   - three cells for each bone, which say where it is now,
 *   - one cell for each slot: the colour that this person wears there (red, green, blue), and how
 *     rough it is. The cell stays empty when they do not wear it,
 *   - and one cell that says how much of the person can be seen.
 *
 *   | hips     | chest    | nape     | …  | skin | arms | hair | …  | seen |
 *
 * A cell holds four numbers. WebGL has no tables, so this one goes to the graphics card as a
 * picture (a texture), in which every cell is a pixel. The shapes of the wardrobe stay on the
 * graphics card as they are: whoever moves or changes clothes gets new numbers in their row, and
 * nothing else.
 */

const NUMBERS_PER_CELL = 4;
export const CELLS_PER_BONE = 3;

/** In which column the slots begin, and which one says how much of somebody can be seen. */
export const FIRST_SLOT = BONES.length * CELLS_PER_BONE;
export const SEEN = FIRST_SLOT + SLOTS.length;
const COLUMNS = SEEN + 1;

export interface Table {
  readonly texture: DataTexture;
  /** `matrix` takes a point on the body to the place where this bone has brought it. */
  setBone(person: number, bone: Bone, matrix: Matrix4): void;
  setColour(person: number, slot: Slot, colour: ColorRepresentation): void;
  /** `share`: 0 to 1. */
  setSeen(person: number, share: number): void;
}

export function makeTable(people: number): Table {
  const numbers = new Float32Array(people * COLUMNS * NUMBERS_PER_CELL);
  const texture = new DataTexture(numbers, COLUMNS, people, RGBAFormat, FloatType);
  /** Where a cell begins in the long list of numbers. */
  const cell = (person: number, column: number) => (person * COLUMNS + column) * NUMBERS_PER_CELL;
  const rgb = new Color();

  return {
    texture,

    setBone(person, bone, { elements }) {
      // A matrix has four rows of four numbers, and Three.js keeps them column by column. Each of
      // the first three rows gets a cell. The last row is always 0 0 0 1, so it is left out.
      const start = cell(person, BONES.indexOf(bone) * CELLS_PER_BONE);
      for (let row = 0; row < CELLS_PER_BONE; row++) {
        for (let column = 0; column < 4; column++) {
          numbers[start + row * NUMBERS_PER_CELL + column] = elements[column * 4 + row];
        }
      }
    },

    setColour(person, slot, colour) {
      const { r, g, b } = rgb.set(colour);
      numbers.set([r, g, b, ROUGHNESS[slot]], cell(person, FIRST_SLOT + SLOTS.indexOf(slot)));
    },

    setSeen(person, share) {
      numbers[cell(person, SEEN)] = share;
    },
  };
}
