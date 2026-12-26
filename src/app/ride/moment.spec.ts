import { WIDE } from '../shared/media';
import { useMedia } from '../../testing/fake-media';
import { currentShot } from './cameras';
import { Drives } from './drives';
import { WHEEL_RADIUS } from './jeepney/dimensions';
import { layout, positionOf } from './layout';
import { momentAt } from './moment';
import { STOP } from './opening';

describe('momentAt', () => {
  let drives: Drives;

  const moment = () =>
    momentAt({
      dt: 0,
      now: 1000,
      drives,
      play: { beep: 0, near: 0, turn: 0, ring: 0 },
      pointer: 0,
      brake: 0,
    });

  beforeEach(() => {
    useMedia(WIDE);
    Object.assign(layout, {
      width: 1425,
      height: 900,
      tallHeight: 900,
      scroll: 0,
      sections: [0, 1, 2, 3, 4, 5].map((i) => ({ top: i * 1800, hold: 900 })),
      drawing: { x: 831.7, ground: 377.4, scale: 76.5 },
    });
    drives = new Drives();
  });

  afterEach(() => (layout.drawing = null));

  it('films the opening from beside the jeepney: the camera drives along with it', () => {
    drives.open();

    const f = moment();

    expect(f.shot).toBe(f.opening!.shot);
    expect(f.jeepney).toEqual({ x: -f.opening!.left, z: 0, heading: 0 });
    expect(f.watched).toEqual(f.jeepney);
  });

  it('begins it with the holes in the wheels where they are in the drawing', () => {
    drives.open();

    const turns = moment().travelled / (2 * Math.PI * WHEEL_RADIUS);

    expect((turns * 8) % 1).toBeCloseTo(0, 5); // There are eight of them.
  });

  it('mirrors the light of the opening in the steel, and switches the headlights on', () => {
    drives.open();
    expect(moment().wink).toBe(0);

    for (let ms = 0; ms < 280; ms += 20) {
      drives.step(ms, 20);
    }

    const f = moment();
    expect(f.wink).toBeCloseTo(1, 1);
    expect(f.sweep).toBeGreaterThan(-90);
    expect(f.sweep).toBeLessThan(f.opening!.light);
  });

  it('is at the first screen when the opening is over', () => {
    drives.open();
    for (let ms = 0; ms <= STOP + 20; ms += 20) {
      drives.step(ms, 20);
    }

    const f = moment();

    expect(f.opening).toBeNull();
    expect(f.shot).toBe(currentShot());
    expect(f.jeepney.x).toBeCloseTo(0);
  });

  it('is there at once when the drawing has gone, because the page has changed its shape', () => {
    drives.open();
    layout.drawing = null;

    const f = moment();

    expect(f.opening).toBeNull();
    expect(f.shot).toBe(currentShot());
    expect(f.jeepney.x).toBeCloseTo(0);
  });

  it('knows where the ground is when a swipe has brought the page there before the picture', () => {
    layout.scroll = positionOf(2);
    layout.page = positionOf(3);

    const f = moment();

    expect(f.x2).toBe(0);
    expect(f.ground).toEqual([1, 1, 1, 0, 0]);
  });

  it('lets the jeepney roll on to its mark at the last stop, while the camera waits there', () => {
    layout.scroll = layout.sections[5].top;
    const { jeepney: mark } = moment();

    drives.halt();

    const { jeepney, watched } = moment();
    expect(Math.hypot(jeepney.x - mark.x, jeepney.z - mark.z)).toBeCloseTo(drives.left, 2);
    expect(watched).toEqual(mark);
  });
});
