import { whatIsThere } from './road';

describe('whatIsThere', () => {
  const all = (f: Parameters<typeof whatIsThere>[0]) => Object.values(whatIsThere(f));

  it('is all there at the stops', () => {
    expect(all({ x2: 1, x3: 0, ground: [1, 1, 1, 0, 0] })).toEqual([1, 1, 1]);
  });

  it('goes with the ground when a swipe takes that away before the picture has moved on', () => {
    // The page is in Projects, and the picture is still at the last stop.
    expect(all({ x2: 1, x3: 0, ground: [1, 1, 1, 1, 0] })).toEqual([0, 0, 0]);
    // The page is back in Tools, and the picture is still at the first stop.
    expect(all({ x2: 1, x3: 0, ground: [1, 1, 0, 0, 0] })).toEqual([0, 0, 0]);
  });

  it('comes with the picture, although the ground is there already', () => {
    expect(all({ x2: 0.2, x3: 0, ground: [1, 1, 1, 0, 0] })).toEqual([0, 0, 0]);
    expect(all({ x2: 1, x3: 0.8, ground: [1, 1, 1, 0, 0] })).toEqual([0, 0, 0]);
  });

  it('has nobody standing on the ground of the next section', () => {
    // On a phone people stand at 62% of the height of the window, and that ground comes from below.
    expect(whatIsThere({ x2: 1, x3: 0, ground: [1, 1, 1, 0.38, 0] }).people).toBe(0);
  });
});
