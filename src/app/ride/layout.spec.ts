import { useMedia } from '../../testing/fake-media';
import { CALM } from '../shared/media';
import type { Place } from '../shared/places';
import {
  changeOf,
  layout,
  placeAt,
  positionOf,
  scrolledPast,
  scrolledThrough,
  through,
} from './layout';

/** Six sections in a window that is 800 pixels high. The numbers are how far each one is held. */
function layOut(...holds: readonly number[]): void {
  let top = 0;
  layout.sections = holds.map((hold) => {
    const box = { top, hold };
    top += hold + 800;
    return box;
  });
  layout.scroll = 0;
}

describe('layout', () => {
  beforeEach(() => layOut(0, 2000, 400, 5000, 3000, 0));

  it('says how far a section has been scrolled through, and how far it has changed into the next', () => {
    layout.scroll = 800 + 500;
    expect([scrolledThrough(0), scrolledThrough(1), scrolledThrough(2)]).toEqual([1, 0.25, 0]);
    expect([scrolledPast(0), scrolledPast(1)]).toEqual([1, 0]);

    layout.scroll = 800 + 2000 + 200;
    expect(scrolledThrough(1)).toBe(1);
    expect(scrolledPast(1)).toBe(0.25);
  });

  it('finds the way back from a scroll position to the place', () => {
    const places: readonly Place[] = [
      [0, 0, 0],
      [1, 0.5, 0],
      [1, 1, 0.5],
      [3, 0.285, 0],
      [4, 0.92, 0],
      [5, 0, 0],
    ];
    for (const place of places) {
      const [section, held, change] = placeAt(positionOf(...place));

      expect(section).toBe(place[0]);
      expect(held).toBeCloseTo(place[1]);
      expect(change).toBeCloseTo(place[2]);
    }
  });

  it('jumps between finished pictures for somebody who asked for less motion', () => {
    useMedia(CALM);

    layout.scroll = positionOf(1, 0.3);
    expect(through(1)).toBe(0.5);

    layout.scroll = positionOf(1, 1, 0.4);
    expect(changeOf(1)).toBe(0);
    layout.scroll = positionOf(1, 1, 0.6);
    expect(changeOf(1)).toBe(1);
  });
});
