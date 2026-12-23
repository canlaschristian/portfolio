import { STOPS, roadAt } from '../route';
import { HALF_ROAD, runsAlongZ } from './beside-road';
import { YEAR, placeOfYear } from './years';

describe('placeOfYear', () => {
  it('puts every year beside the road, not on it', () => {
    for (const stop of STOPS) {
      for (const isWide of [true, false]) {
        const { x, z, scale } = placeOfYear(stop, isWide);
        const road = roadAt(stop.at);
        const away = runsAlongZ(stop) ? Math.abs(x - road.x) : Math.abs(z - road.z);
        expect(away - (YEAR.height * scale) / 2).toBeGreaterThan(HALF_ROAD);
      }
    }
  });
});
