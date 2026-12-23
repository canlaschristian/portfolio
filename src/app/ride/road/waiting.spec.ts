import { WAITING } from '../people/cast';
import { LAST, STOPS, roadAt } from '../route';
import { HALF_ROAD } from './beside-road';
import { waitingPlaces } from './waiting';

describe('waitingPlaces', () => {
  it('keeps everybody off the road, also behind the next corner', () => {
    const road = Array.from({ length: LAST * 4 }, (_, i) => roadAt(i / 4));
    for (const { x, z } of waitingPlaces()) {
      const nearest = Math.min(...road.map((point) => Math.hypot(point.x - x, point.z - z)));
      expect(nearest).toBeGreaterThan(HALF_ROAD + 0.3);
    }
  });

  it('lets exactly one person of every crowd hail the jeepney', () => {
    const crowds = STOPS.map(({ at }) => waitingPlaces().filter(({ stop }) => stop === at));
    for (const crowd of crowds.filter(({ length }) => length > 0)) {
      expect(crowd.filter(({ order }) => order === 0)).toHaveLength(1);
    }
  });

  it('has a place for everybody who was dressed for it', () => {
    expect(waitingPlaces().length).toBeGreaterThanOrEqual(WAITING.length);
  });
});
