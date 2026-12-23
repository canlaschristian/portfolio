import { approach, clamp, glide, lerp, rad, smoothstep } from './maths';

describe('maths', () => {
  it('keeps a number between two others', () => {
    expect([clamp(-1), clamp(0.4), clamp(7), clamp(7, 2, 5)]).toEqual([0, 0.4, 1, 5]);
  });

  it('finds a number on the way from one to another', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
  });

  it('knows degrees', () => {
    expect(rad(180)).toBe(Math.PI);
  });

  it.each([
    ['smoothstep', (v: number) => smoothstep(0, 1, v)],
    ['glide', glide],
  ])('%s starts at 0, ends at 1, and is half way in the middle', (_, ease) => {
    expect([ease(-3), ease(0), ease(0.5), ease(1), ease(3)]).toEqual([0, 0, 0.5, 1, 1]);
  });

  it('eases backwards when the first number is the larger one', () => {
    expect([smoothstep(8, 4, 9), smoothstep(8, 4, 6), smoothstep(8, 4, 3)]).toEqual([0, 0.5, 1]);
  });

  it('comes closer in the same time, however many frames that takes', () => {
    let inSteps = 0;
    for (let i = 0; i < 10; i++) {
      inSteps = approach(inSteps, 1, 5, 0.01);
    }

    expect(inSteps).toBeCloseTo(approach(0, 1, 5, 0.1));
  });
});
