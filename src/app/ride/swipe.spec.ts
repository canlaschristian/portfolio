import { nextRest } from './swipe';

const RESTS = [0, 900, 1500, 2100, 3000];

describe('nextRest', () => {
  it('drives on the way the finger was going', () => {
    expect(nextRest(RESTS, 900, 1100)).toBe(1500);
    expect(nextRest(RESTS, 1500, 1400)).toBe(900);
  });

  it('goes past a picture that a long swipe has already passed', () => {
    expect(nextRest(RESTS, 900, 1700)).toBe(2100);
    expect(nextRest(RESTS, 3000, 1600)).toBe(1500);
  });

  it('goes back only after a slip of the finger', () => {
    expect(nextRest(RESTS, 900, 915)).toBe(900);
    expect(nextRest(RESTS, 900, 885)).toBe(900);
  });

  it('goes to the nearest picture when a finger has only stopped the page on its way', () => {
    expect(nextRest(RESTS, 1000, 1000)).toBe(900);
    expect(nextRest(RESTS, 1300, 1310)).toBe(1500);
  });

  it('stops where the page ends', () => {
    expect(nextRest(RESTS, 2100, 3100)).toBeUndefined();
  });
});
