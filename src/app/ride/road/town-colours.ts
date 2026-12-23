import { Color } from 'three';
import { clamp, rad } from '../maths';
import { PALETTE, type PaletteColour } from '../palette';
import { STOPS } from '../route';
import { mixColours } from '../three-helpers';
import { runsAlongZ } from './beside-road';

/*
 * The ground of Experience: every town has a colour of its own. On the way to the next town, the
 * colour of that town comes up the screen as if the ground there were painted with it. It has a hard
 * edge, so that two colours are never mixed.
 */

/**
 * How long after a stop the next colour sets out, and how long it is on its way. Both are shares of
 * the section's scroll.
 */
const SETS_OUT = 0.058;
const ON_ITS_WAY = 0.099;

export interface TownColours {
  /** The colour that lies there already, and the one that comes over it. */
  readonly old: PaletteColour;
  readonly next: PaletteColour;
  /** How far the next one has come, from 0 at the bottom of the screen to 1 at the top. */
  readonly risen: number;
  /**
   * The edge between them lies along the stretch of road that the jeepney is leaving. This is the
   * direction from there into the next colour: in radians, clockwise from the right.
   */
  readonly direction: number;
}

/** The ground at one moment. `d3`: how far through the section, 0 to 1. */
export function townColours(d3: number): TownColours {
  /** The last town whose colour has set out, and how far it has come. */
  let town = 0;
  let risen = 1;
  for (let i = 1; i < STOPS.length; i++) {
    const progress = (d3 - STOPS[i - 1].scroll - SETS_OUT) / ON_ITS_WAY;
    if (progress > 0) {
      town = i;
      risen = clamp(progress);
    }
  }
  return {
    old: STOPS[Math.max(0, town - 1)].ground,
    next: STOPS[town].ground,
    risen,
    direction: rad(runsAlongZ(STOPS[town]) ? 120 : 60),
  };
}

/** Whether the whole ground has the next colour. */
export function isCovered({ old, next, risen }: TownColours): boolean {
  return risen >= 1 || old === next;
}

const blend = new Color();

/** The ground as the steel mirrors it: there, and only there, the colours of two towns are mixed. */
export function mirroredColour(d3: number): string {
  const { old, next, risen } = townColours(d3);
  return `#${mixColours(PALETTE[old], PALETTE[next], risen, blend).getHexString()}`;
}

/** The colour under the menu. The edge is slanted, so it gets there before it has left the screen. */
export function colourAtTop(colours: TownColours): PaletteColour {
  return isCovered(colours) || colours.risen > 0.74 ? colours.next : colours.old;
}

/**
 * The point on the edge that is nearest to the middle of a screen of `width` by `height` pixels. The
 * edge sets out from a lower corner, where nothing is covered yet, and ends at the opposite one.
 */
export function pointOnEdge(
  { risen, direction }: TownColours,
  width: number,
  height: number,
): { x: number; y: number } {
  const x = Math.cos(direction);
  const y = Math.sin(direction);
  const fromMiddle = ((width * Math.abs(x) + height * y) / 2) * (1 - 2 * risen);
  return { x: width / 2 + x * fromMiddle, y: height / 2 + y * fromMiddle };
}
