import { WORDING } from './wording';

describe('WORDING', () => {
  it('has no more stops than the band has room for, and none that is too long', () => {
    expect(WORDING.stops.length).toBeLessThanOrEqual(4);
    for (const stop of WORDING.stops) {
      expect(stop.length).toBeLessThanOrEqual(10);
    }
  });
});
