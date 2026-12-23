import { Box3 } from 'three';
import { STOPS } from '../route';
import { PIECES, SURFACES } from './pieces';
import { layOut } from './sheet';
import { workshop } from './workshop';

describe('the pieces of the load', () => {
  /** The space that each piece takes up on the rack, in metres. */
  function spaces(): Box3[] {
    const sheet = layOut(SURFACES);
    return PIECES.map(({ piece, x, z, turn }) => {
      const space = new Box3();
      for (const shape of piece.build(workshop(sheet, z)).body) {
        shape.rotateY(turn).translate(x, 0, z).computeBoundingBox();
        space.union(shape.boundingBox!);
      }
      return space;
    });
  }

  it('are as many as there are jobs', () => {
    expect(PIECES).toHaveLength(STOPS.length);
  });

  it('fall one at a time', () => {
    const starts = PIECES.map(({ from }, i) => STOPS[i].scroll - from);

    starts.slice(1).forEach((start, i) => expect(start).toBeGreaterThan(STOPS[i].scroll));
  });

  it('stand behind one another without touching', () => {
    const all = spaces();

    all.slice(1).forEach((space, i) => expect(space.max.x).toBeLessThan(all[i].min.x));
  });

  it('stand on the deck, neither above it nor in it', () => {
    spaces().forEach(({ min }) => expect(min.y).toBeCloseTo(0, 1));
  });
});
