import { PALETTE } from '../palette';
import { STOPS } from '../route';
import { colourAtTop, isCovered, mirroredColour, pointOnEdge, townColours } from './town-colours';

describe('townColours', () => {
  /** Between the stops `i - 1` and `i`, at the share `k` of the way. */
  const between = (i: number, k: number) => {
    const { scroll } = STOPS[i - 1];
    return townColours(scroll + (STOPS[i].scroll - scroll) * k);
  };
  const manyShares = Array.from({ length: 101 }, (_, i) => i / 100);

  it('shows the colour of each town while the jeepney stands there', () => {
    for (const stop of STOPS) {
      const colours = townColours(stop.scroll);
      expect(isCovered(colours)).toBe(true);
      expect(colourAtTop(colours)).toBe(stop.ground);
    }
  });

  it('leaves the ground alone between two towns of one colour', () => {
    const twins = STOPS.flatMap((stop, i) =>
      i > 0 && STOPS[i - 1].ground === stop.ground ? [i] : [],
    );
    for (const i of twins) {
      expect(manyShares.every((k) => isCovered(between(i, k)))).toBe(true);
    }
  });

  it('lets the next colour in at the bottom of the screen, until it fills all of it', () => {
    const width = 390;
    const height = 844;
    /** How far inside the next colour a point of the screen is, in pixels. Below 0 it is outside. */
    const inside = (i: number, risen: number, x: number, y: number) => {
      const colours = { ...between(i, 0.5), risen };
      const edge = pointOnEdge(colours, width, height);
      const { direction } = colours;
      return (x - edge.x) * Math.cos(direction) + (y - edge.y) * Math.sin(direction);
    };
    const corners = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ];
    for (let i = 1; i < STOPS.length; i++) {
      const before = corners.map(([x, y]) => inside(i, 0, x, y));
      const after = corners.map(([x, y]) => inside(i, 1, x, y));
      expect(Math.max(...before)).toBeCloseTo(0);
      expect(Math.min(...after)).toBeCloseTo(0);
      expect(inside(i, 0.5, width / 2, height)).toBeGreaterThan(0);
      expect(inside(i, 0.5, width / 2, 0)).toBeLessThan(0);
    }
  });
});

describe('mirroredColour', () => {
  it('mixes the colours of two towns between them, and is the colour of the ground at a stop', () => {
    expect(STOPS.map(({ scroll }) => mirroredColour(scroll))).toEqual(
      STOPS.map(({ ground }) => PALETTE[ground]),
    );

    // The next colour is half way up the screen here.
    const halfWay = mirroredColour(STOPS[0].scroll + 0.058 + 0.099 / 2);
    expect(halfWay).not.toBe(PALETTE[STOPS[0].ground]);
    expect(halfWay).not.toBe(PALETTE[STOPS[1].ground]);
  });
});
