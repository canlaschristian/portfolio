import { layout } from '../layout';
import type { Page } from '../page';
import { PALETTE } from '../palette';
import { colourAtTop, isCovered, pointOnEdge, townColours } from './town-colours';

/**
 * Gives the ground of Experience and the menu above it the colours of the towns. The function that
 * this returns does it for one moment.
 */
export function groundPainter({ sections, land, menu }: Page): (d3: number) => void {
  const ground = sections[3];
  let painted = '';

  return (d3) => {
    const colours = townColours(d3);
    const { old, next, direction } = colours;
    const covered = isCovered(colours);

    const colour = PALETTE[covered ? next : old];
    if (colour !== painted) {
      painted = colour;
      ground.style.backgroundColor = colour;
    }

    // `land` is a square, larger than any screen. The middle of its left side goes on the edge of
    // the next colour. Then it is turned round that point, so that it covers everything beyond.
    land.style.visibility = covered ? 'hidden' : 'visible';
    if (!covered) {
      const { x, y } = pointOnEdge(colours, layout.width, layout.tallHeight);
      land.style.backgroundColor = PALETTE[next];
      land.style.transform = `translate(${x}px, ${y}px) rotate(${direction}rad)`;
    }

    // Teal is the one ground that is too dark for ink.
    const top = colourAtTop(colours);
    menu.style.setProperty('--road', PALETTE[top]);
    menu.style.setProperty('--on-road', top === 'teal' ? PALETTE.cream : PALETTE.ink);
  };
}
