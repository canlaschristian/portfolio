import { EXPERIENCE } from '../content/experience';
import { LAST, STOPS, nearestStop, roadAt } from './route';
import type { RoadPoint } from './types';

/** How far apart two points of the road are, in metres. */
const distance = (a: RoadPoint, b: RoadPoint) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the route', () => {
  it('has one stop for each job, in the same order', () => {
    expect(EXPERIENCE).toHaveLength(STOPS.length);
    expect(STOPS.map(({ name, year }) => `${year} ${name}`)).toEqual(
      EXPERIENCE.map(({ employer, year }) => `${year} ${employer}`),
    );
  });

  it('is one road without a gap: a metre on it is a metre', () => {
    for (let metres = 0; metres < LAST; metres++) {
      const step = distance(roadAt(metres), roadAt(metres + 1));
      // In the bends the straight line between two points is a little shorter.
      expect(step).toBeGreaterThan(0.98);
      expect(step).toBeLessThan(1.001);
    }
  });

  it('knows which stop is nearest', () => {
    expect(STOPS.map(({ scroll }) => nearestStop(scroll))).toEqual([0, 1, 2, 3, 4]);
    expect(nearestStop(0)).toBe(0);
    expect(nearestStop(1)).toBe(4);
  });
});
