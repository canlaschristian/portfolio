import { Drives } from './drives';
import { ARRIVE } from './route';

describe('Drives', () => {
  let drives: Drives;

  /** Goes through some seconds, 60 frames each. */
  function play(seconds: number, each: (now: number) => void, start = 1000): void {
    for (let now = start; now <= start + seconds * 1000; now += 1000 / 60) {
      drives.step(now);
      each(now);
    }
  }

  /** How often a light goes on in the numbers that it has shone with. */
  const flashes = (shone: readonly number[]) =>
    shone.filter((light, i) => light > 0.5 && !(shone[i - 1] > 0.5)).length;

  beforeEach(() => (drives = new Drives()));

  it('stands on its mark when nobody has asked for a drive', () => {
    expect(drives.left).toBe(0);
    expect(drives.isBusy(0)).toBe(false);
  });

  it('comes from afar, with its headlights on, flashes twice and stops on its mark', () => {
    const lefts: number[] = [];
    const shone: number[] = [];
    drives.arrive();
    expect(drives.left).toBe(ARRIVE);

    play(2.6, (now) => {
      lefts.push(drives.left);
      shone.push(drives.headlights(now));
    });

    expect(shone[0]).toBeCloseTo(1);
    expect(lefts).toEqual([...lefts].sort((a, b) => b - a));
    expect(lefts.at(-1)).toBe(0);
    // Once from the start on, and twice on the way.
    expect(flashes(shone)).toBe(3);
  });

  it('starts the drive with the first frame, however late that comes', () => {
    drives.arrive();

    drives.step(90_000);

    expect(drives.left).toBe(ARRIVE);
  });

  it('flashes twice where it stands when it takes the place of its picture', () => {
    const shone: number[] = [];
    drives.greet(1000);

    play(1, (now) => shone.push(drives.headlights(now)));

    expect(drives.left).toBe(0);
    expect(flashes(shone)).toBe(2);
  });

  it('runs one bar of light along the steel, then has nothing more to show', () => {
    const swept: number[] = [];
    drives.greet(1000);

    play(3, (now) => swept.push(drives.sweep(now)));

    const seen = swept.filter((at) => at > -99);
    expect(seen.length).toBeGreaterThan(60);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(drives.isBusy(5000)).toBe(false);
  });

  it('rolls on to its mark at the last stop', () => {
    drives.halt();
    expect(drives.left).toBeLessThan(1);

    play(1, () => undefined);

    expect(drives.left).toBe(0);
  });
});
