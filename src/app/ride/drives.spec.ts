import { Drives } from './drives';
import { STOP } from './opening';

/** How long one frame is on a screen that shows sixty in a second. */
const FRAME = 1000 / 60;

describe('Drives', () => {
  let drives: Drives;

  /** Goes through some seconds, 60 frames each. */
  function play(
    seconds: number,
    each: (now: number) => void = () => undefined,
    start = 1000,
  ): void {
    for (let now = start; now <= start + seconds * 1000; now += FRAME) {
      drives.step(now, FRAME);
      each(now);
    }
  }

  /** How often a light goes on in the numbers that it has shone with. */
  const flashes = (shone: readonly number[]) =>
    shone.filter((light, i) => light > 0.5 && !(shone[i - 1] > 0.5)).length;

  beforeEach(() => (drives = new Drives()));

  it('stands on its mark when nobody has asked for a drive', () => {
    expect(drives.left).toBe(0);
    expect(drives.opening).toBeNull();
    expect(drives.isBusy(0)).toBe(false);
  });

  it('counts the milliseconds of the opening, until the jeepney has stopped', () => {
    drives.open();
    expect(drives.opening).toBe(0);

    play(1);
    expect(drives.opening).toBeCloseTo(1000, -2);
    expect(drives.isBusy(2000)).toBe(true);

    play(0.5);
    expect(drives.opening).toBeNull();
  });

  it('flashes twice as soon as it has stopped, and not on the way', () => {
    const shone: number[] = [];
    drives.open();

    play(STOP / 1000 - 0.05, (now) => shone.push(drives.headlights(now)));
    expect(flashes(shone)).toBe(0);

    play(1, (now) => shone.push(drives.headlights(now)), 5000);
    expect(flashes(shone)).toBe(2);
  });

  it('is busy until it has flashed, however late the opening ends', () => {
    drives.open();
    play(1.5, undefined, 50_000);

    expect(drives.opening).toBeNull();
    expect(drives.isBusy(51_600)).toBe(true);
    expect(drives.isBusy(53_000)).toBe(false);
  });

  it('goes on where it was when the browser was busy for a moment', () => {
    drives.open();
    play(0.3);
    const before = drives.opening!;

    drives.step(20_000, 600);

    expect(drives.opening! - before).toBeLessThanOrEqual(50);
  });

  it('shows fewer pictures on a very slow computer, not a slower film', () => {
    let now = 0;
    drives.open();

    while (drives.opening !== null) {
      now += 250;
      drives.step(now, 250);
    }

    expect(now).toBeLessThanOrEqual(STOP + 600);
  });

  it('hurries when the visitor wants to go on: it is over in a third of a second', () => {
    drives.open();
    play(0.1);

    drives.hurry();
    play(0.1);
    expect(drives.opening).not.toBeNull(); // It does not jump to the end.
    play(0.2);

    expect(drives.opening).toBeNull();
  });

  it('takes its time with an opening after a hurried one', () => {
    drives.open();
    drives.hurry();
    drives.stop();

    drives.open();
    play(0.5);

    expect(drives.opening).toBeCloseTo(500, -2);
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
    const lefts: number[] = [];
    drives.halt();
    expect(drives.left).toBeLessThan(1);

    play(1, () => lefts.push(drives.left));

    expect(lefts).toEqual([...lefts].sort((a, b) => b - a));
    expect(lefts.at(-1)).toBe(0);
    expect(drives.opening).toBeNull();
  });

  it('starts to roll with the first frame, however late that comes', () => {
    drives.halt();
    const { left } = drives;

    drives.step(90_000, FRAME);

    expect(drives.left).toBe(left);
  });
});
