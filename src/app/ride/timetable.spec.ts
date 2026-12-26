import { HALTS } from '../shared/places';
import { layout, positionOf, scrolledPast, scrolledThrough } from './layout';
import { lerp } from './maths';
import { arrival } from './people/boarding';
import { SEATS } from './people/seats';
import { TIMETABLE, rideOn } from './timetable';

/** One frame, in seconds. */
const FRAME = 1 / 60;

describe('rideOn', () => {
  /** The finished pictures that a swipe can end on, as scroll positions. */
  let rests: readonly number[];

  /** Where the picture is in each frame, until it has come to rest at `goal`, in pixels. */
  function ride(start: number, goal: number): readonly number[] {
    const way = [start];
    while (Math.abs(way[way.length - 1] - goal) > 0.3 && way.length < 1000) {
      way.push(rideOn(way[way.length - 1], goal, FRAME));
    }
    return way;
  }
  const seconds = (way: readonly number[]) => (way.length - 1) * FRAME;

  beforeEach(() => {
    // A phone with a window that is 750 pixels high.
    const holds = [0, 900, 375, 3150, 1575, 0];
    layout.sections = holds.map((hold, i) => ({
      top: holds.slice(0, i).reduce((sum, h) => sum + h + 750, 0),
      hold,
    }));
    rests = HALTS.flatMap((halts, section) => halts.map((halt) => positionOf(section, halt)));
  });

  it('has a line for every finished picture', () => {
    const places = TIMETABLE.map(([section, through, change]) => [section, through, change].join());

    for (const [section, halts] of HALTS.entries()) {
      for (const halt of halts) {
        expect(places).toContain([section, halt, 0].join());
      }
    }
  });

  it('gives every scene the time to be seen, however fast the swipe was', () => {
    for (let i = 1; i < rests.length; i++) {
      const time = seconds(ride(rests[i - 1], rests[i]));

      expect(time).toBeGreaterThan(1.5);
      expect(time).toBeLessThan(5.5);
    }
  });

  it('answers a swipe at once: no scene begins with a picture that stands still', () => {
    // Where the picture has begun to move, as was seen by comparing pictures; see the timetable.
    const moving = [
      [0, positionOf(0, 0, 0.12)],
      [3, positionOf(1, 1, 0.2)],
      [10, positionOf(3, 1, 0.1)],
      [11, positionOf(4, 0.13)],
      [12, positionOf(4, 0.42)],
      [13, positionOf(4, 0.68)],
      [14, positionOf(4, 1, 0.08)],
    ] as const;

    for (const [scene, position] of moving) {
      const waiting = ride(rests[scene], rests[scene + 1]).filter((y) => y < position);

      expect(seconds(waiting)).toBeLessThan(0.35);
    }
  });

  it('gives eleven passengers three seconds to get on, and they walk evenly', () => {
    const way = ride(positionOf(1, 1), positionOf(2, 1));
    const others = SEATS.filter(({ passesFare }) => !passesFare);

    /** How far they are in each frame while anybody is on the way. */
    const progress = way
      .map((position) => {
        const f = { x1: scrolledPast(1, position), x2: 0, d2: scrolledThrough(2, position) };
        return others.map((seat) => arrival(seat, f));
      })
      .filter((all) => all.some((k) => k > 0) && all.some((k) => k < 1));
    const steps = progress.slice(1).map(([first], i) => first - progress[i][0]);

    expect(others.length).toBe(11);
    expect(progress.length * FRAME).toBeGreaterThan(2.7);
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.1);
  });

  it('never goes back on its way', () => {
    for (let i = 1; i < rests.length; i++) {
      const way = ride(rests[i - 1], rests[i]);

      expect(way).toEqual([...way].sort((a, b) => a - b));
    }
  });

  it('goes back faster, but not so fast that nobody sees it', () => {
    for (let i = 1; i < rests.length; i++) {
      const [forwards, backwards] = [
        ride(rests[i - 1], rests[i]),
        ride(rests[i], rests[i - 1]),
      ].map(seconds);

      expect(backwards).toBeLessThan(forwards * 0.85);
      expect(backwards).toBeGreaterThan(1.2);
    }
  });

  it('stays with a finger that moves the page slowly', () => {
    let page = positionOf(3, 0.3);
    let picture = page;
    for (let frame = 0; frame < 60; frame++) {
      page += 4; // 240 pixels a second.
      picture = rideOn(picture, page, FRAME);

      expect(page - picture).toBeLessThan(40);
    }
  });

  it('hurries past the scenes that somebody has swiped over, and shows the last one in full', () => {
    const [first, second, third, fourth] = [1, 2, 3, 4].map((job) => positionOf(3, HALTS[3][job]));
    const oneScene = seconds(ride(third, fourth));

    const way = ride(first, fourth);

    const lastScene = way.filter((position) => position >= third);
    expect(second).toBeLessThan(third);
    expect(seconds(lastScene)).toBeGreaterThan(oneScene - 0.2);
    expect(seconds(way)).toBeLessThan(oneScene + 1);
  });

  it('does not hurry when a finger pulls the page a little past the next picture', () => {
    for (let i = 1; i < rests.length - 1; i++) {
      const [start, next] = [rests[i - 1], rests[i]];
      const planned = TIMETABLE.filter(([section, through, change]) => {
        const position = positionOf(section, through, change);
        return position > start && position <= next;
      }).reduce((sum, [, , , time]) => sum + time, 0);

      const way = ride(start, lerp(next, rests[i + 1], 0.4));

      expect(seconds(way.filter((position) => position < next))).toBeGreaterThan(planned - 0.05);
    }
  });

  it('comes to rest where the page is, also where a phone lets it be pulled over its edges', () => {
    const end = rests[rests.length - 1];

    for (const goal of [positionOf(3, 0.4), end + 80, -60]) {
      const way = ride(goal < 0 ? 0 : goal - 300, goal);

      expect(Math.abs(way[way.length - 1] - goal)).toBeLessThan(0.3);
      expect(seconds(way)).toBeLessThan(4);
    }
  });
});
