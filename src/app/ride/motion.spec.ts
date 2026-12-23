import { layout, positionOf } from './layout';
import { distanceDriven, isSwaying, rock, settle, weigh } from './motion';
import { END, PARK, STOPS } from './route';

describe('motion', () => {
  beforeEach(() => {
    const holds = [0, 2000, 400, 5000, 3000, 0];
    layout.sections = holds.map((hold, i) => ({
      top: holds.slice(0, i).reduce((sum, h) => sum + h + 800, 0),
      hold,
    }));
  });

  it('drives on and on as the page is scrolled, and never back', () => {
    const last = positionOf(5);
    let before = 0;
    for (layout.scroll = 0; layout.scroll <= last; layout.scroll += 10) {
      const driven = distanceDriven();
      expect(driven).toBeGreaterThanOrEqual(before - 1e-9);
      expect(driven - before).toBeLessThan(1);
      before = driven;
    }

    expect(before).toBeCloseTo(END, 1);
  });

  it('is at each stop when its job is told, and parked for the projects', () => {
    for (const { at, scroll } of STOPS) {
      layout.scroll = positionOf(3, scroll);
      expect(distanceDriven()).toBeCloseTo(at, 3);
    }

    layout.scroll = positionOf(4);
    expect(distanceDriven()).toBeCloseTo(PARK, 3);
  });

  it('lets the body rock after a push, and come to rest', () => {
    settle();
    weigh(0, 0, 0.016);
    expect(isSwaying()).toBe(false);

    rock(0.34);
    weigh(0, 0, 0.016);
    expect(isSwaying()).toBe(true);

    for (let i = 0; i < 300; i++) {
      weigh(0, 0, 0.016);
    }
    expect(isSwaying()).toBe(false);
  });

  it('dips when it brakes, and stays on its springs whatever happens', () => {
    settle();
    let travelled = 0;
    const drive = (metresPerSecond: number, frames: number) => {
      let pitch = 0;
      for (let i = 0; i < frames; i++) {
        travelled += metresPerSecond * 0.016;
        pitch = weigh(travelled, 0, 0.016).pitch;
        expect(Math.abs(pitch)).toBeLessThanOrEqual(0.065);
      }
      return pitch;
    };

    drive(20, 120);
    expect(drive(2, 8)).toBeLessThan(0);
  });
});
