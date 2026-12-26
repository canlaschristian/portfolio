import { WIDE } from '../shared/media';
import { useMedia } from '../../testing/fake-media';
import { onScreen } from './cameras';
import { layout } from './layout';
import { type Opening, STOP, entrance, openingAt } from './opening';
import type { Shot } from './types';

const HERO = { fov: 21, yaw: 27, pitch: 6, x: 0.16, y: 1.2, z: 0, w: 4.78, h: 2.85, cx: 0.5 };

/**
 * Four windows, as measured. `name`: where its letters begin and end, and how high they are; `text`:
 * where the text of the first screen is.
 */
const WINDOWS = {
  'a laptop': {
    shape: WIDE,
    width: 1425,
    height: 900,
    drawing: { x: 831.7, ground: 377.4, scale: 76.5 },
    name: { left: 48, right: 1392, high: 382.5 },
    text: { left: 942, right: 1374, top: 567 },
    hero: { ...HERO, fov: 28.46, yaw: 38, pitch: 2, x: 0.1, w: 5.2, h: 3.1 },
    fitted: { cx: 0.2964, cy: 0.6634, bw: 0.5782, bh: 0.95, az: 48 },
  },
  'a low and very wide window': {
    shape: WIDE,
    width: 2185,
    height: 700,
    drawing: { x: 1186.9, ground: 293.9, scale: 59.5 },
    name: { left: 819, right: 2106, high: 297.5 },
    text: { left: 76, right: 508, top: 408 },
    hero: { ...HERO, yaw: 38, pitch: 3.5, x: 0.1, w: 5.2, h: 3.1 },
    fitted: { cx: 0.64, cy: 0.7, bw: 0.615, bh: 0.56, az: 48 },
  },
  'a tablet': {
    shape: '(a tall screen)',
    width: 820,
    height: 1180,
    drawing: { x: 532.2, ground: 510.8, scale: 83.7 },
    name: { left: 23, right: 797, high: 218.3 },
    text: { left: 20, right: 596, top: 990 },
    hero: HERO,
    fitted: { cx: 0.5, cy: 0.5196, bw: 0.97, bh: 0.63, az: 48 },
  },
  'a phone': {
    shape: '(a tall screen)',
    width: 390,
    height: 844,
    drawing: { x: 249.8, ground: 385.8, scale: 37.55 },
    name: { left: 11, right: 379, high: 156.1 },
    text: { left: 20, right: 370, top: 654 },
    hero: HERO,
    fitted: { cx: 0.5, cy: 0.4964, bw: 0.97, bh: 0.5446, az: 48 },
  },
};

/** Where the menu ends, and the letters of the name begin. */
const UNDER_MENU = 58;

describe.each(Object.entries(WINDOWS))('the opening on %s', (_, window) => {
  const { shape, width, height, drawing, name, text } = window;
  const hero: Shot = { ...window.hero, ...window.fitted };
  const at = (ms: number) => openingAt(ms, hero)!;

  /** Where the front wheel touches the road. */
  const wheel = ({ shot }: Opening) => onScreen(shot, [2.2, 0, 0.9]).y;
  const outline = ({ shot }: Opening) => {
    const corners = [-2.9, 3.05].flatMap((x) =>
      [0.02, 2.42].flatMap((y) => [-0.95, 0.95].map((z) => onScreen(shot, [x, y, z]))),
    );
    const xs = corners.map(({ x }) => x);
    const bottom = Math.max(...corners.map(({ y }) => y));
    return { left: Math.min(...xs), right: Math.max(...xs), bottom };
  };
  const top = ({ word }: Opening) => UNDER_MENU + word.y;
  const feet = (o: Opening) => top(o) + name.high;

  /** Every frame of it, on a screen that shows sixty in a second. */
  const frames = () => {
    const all: Opening[] = [];
    for (let ms = 0; ms < STOP; ms += 1000 / 60) {
      all.push(at(ms));
    }
    return all;
  };
  const steps = (value: (o: Opening) => number) =>
    frames()
      .map(value)
      .map((v, i, all) => v - (all[i - 1] ?? v));

  beforeEach(() => {
    useMedia(shape);
    Object.assign(layout, { width, height, tallHeight: height, drawing });
  });
  afterEach(() => (layout.drawing = null));

  it('begins with the live jeepney right where the drawn one is', () => {
    const points = [
      [2.2, 0, 0.9],
      [-1.12, 0, 0.9],
      [-2.7, 2.2, 0.9],
      [1.6, 2.2, 0.9],
    ] as const;

    for (const point of points) {
      const { x, y } = onScreen(at(0).shot, point);
      const drawn = {
        x: drawing.x + point[0] * drawing.scale,
        y: drawing.ground - point[1] * drawing.scale,
      };
      expect(Math.hypot(x - drawn.x, y - drawn.y)).toBeLessThan(2);
    }
  });

  it('leaves everything where it is until the light has reached the headlights', () => {
    const { word, ...rest } = at(240);
    const { word: before, ...first } = at(0);

    expect({ ...rest, light: 0, lamps: 0 }).toEqual({ ...first, light: 0, lamps: 0 });
    expect(word).toEqual(before);
  });

  it('ends on the first screen', () => {
    const last = at(STOP - 1);

    for (const point of [
      [3.05, 0.5, 0.95],
      [-2.9, 2.4, -0.95],
    ] as const) {
      const [a, b] = [onScreen(last.shot, point), onScreen(hero, point)];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1);
    }
    expect(last.left).toBeCloseTo(0, 2);
    expect(last.word.x).toBeCloseTo(0);
    expect(last.word.y).toBeCloseTo(0);
    expect(last.road).toEqual({ y: height - 12, reach: 1, thick: 2 });
    expect(last.menu).toBe(1);
    expect(openingAt(STOP, hero)).toBeNull();
  });

  it('has a road from edge to edge before the first letter comes up behind it', () => {
    for (const o of frames().filter((frame) => top(frame) < frame.road.y)) {
      expect(o.road.reach).toBe(1);
    }
  });

  it('keeps the wheels on the road until the name has risen', () => {
    for (const o of frames().filter((frame) => feet(frame) > frame.road.y)) {
      expect(Math.abs(wheel(o) - o.road.y)).toBeLessThan(4);
    }
  });

  it('holds its best picture for a moment: the name on the road, and the jeepney in front', () => {
    const best = frames().filter((o) => {
      const isInside = name.right + o.word.x <= width;
      const isUp = o.road.y - top(o) > 0.8 * name.high;
      return isInside && isUp && Math.abs(wheel(o) - o.road.y) < 4;
    });

    expect(best.length).toBeGreaterThanOrEqual(6); // A tenth of a second.
  });

  it('has only one word at a time: LOADING is gone when the name is whole', () => {
    for (const o of frames().filter((frame) => feet(frame) <= frame.road.y)) {
      expect(o.fall).toBe(1);
    }
  });

  it('brings the menu when the name is almost in its place', () => {
    for (const o of frames().filter(({ menu }) => menu > 0)) {
      expect(o.word.y).toBeLessThan(name.high / 4);
    }
  });

  it('never lets the jeepney fall back behind the name', () => {
    for (const step of steps((o) => outline(o).right - o.word.x)) {
      expect(step).toBeGreaterThan(-0.01);
    }
  });

  it('is clear of the text when the road uncovers it', () => {
    for (const o of frames().filter(({ road }) => road.y > text.top)) {
      const { left, right, bottom } = outline(o);
      // Beside the text, on either side of it, or above it.
      expect(Math.max(text.left - right, left - text.right, text.top - bottom)).toBeGreaterThan(12);
      // The name is well above it, unless it stands beside it.
      expect(name.left > text.right ? Infinity : text.top - feet(o)).toBeGreaterThan(24);
    }
  });

  it('only ever sinks the road, and moves everything in small steps', () => {
    const middle = (o: Opening) => (outline(o).left + outline(o).right) / 2;

    for (const step of steps(({ road }) => road.y)) {
      expect(step).toBeGreaterThan(-0.01);
      expect(step).toBeLessThan(0.035 * height);
    }
    for (const step of steps(wheel)) {
      expect(Math.abs(step)).toBeLessThan(0.024 * height);
    }
    for (const step of steps(middle)) {
      expect(Math.abs(step)).toBeLessThan(0.04 * width);
    }
  });
});

describe('entrance', () => {
  const held = { isHeld: true, canOpen: true, isCalm: false, scrolled: 0 };
  const open = { ...held, isHeld: false, canOpen: false };

  it('turns the loading screen into the first screen', () => {
    expect(entrance(held)).toBe('opening');
  });

  it('greets where the page has opened before the ride was there', () => {
    expect(entrance(open)).toBe('greeting');
    expect(entrance({ ...open, scrolled: 0.2 })).toBe('greeting');
  });

  it('is simply there when the loading screen has to leave in another way', () => {
    expect(entrance({ ...held, canOpen: false })).toBe('still');
    expect(entrance({ ...held, scrolled: 0.1 })).toBe('still');
  });

  it('is simply there in another section', () => {
    expect(entrance({ ...held, scrolled: 3 })).toBe('still');
    expect(entrance({ ...open, scrolled: 3 })).toBe('still');
  });

  it('does not move for somebody who wants less motion', () => {
    expect(entrance({ ...held, isCalm: true })).toBe('still');
    expect(entrance({ ...open, isCalm: true })).toBe('still');
  });
});
