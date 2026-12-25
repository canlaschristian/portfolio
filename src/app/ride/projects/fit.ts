import { BAYS, cameras, closeUp } from '../cameras';
import { layout } from '../layout';
import { wide } from '../media';
import { Page, copyHeight, paddingBelow } from '../page';
import type { Shot } from '../types';
import { LARGE_ENOUGH, LOWEST_CUT, chooseCut } from './cuts';
import { largestFit } from './largest-fit';
import { SCREEN } from './screens';

/*
 * Fits the picture of Projects to its text. The heading lies over the top of the picture, and the
 * cards stand at its foot. This moves the camera until the jeepney fills the room between them.
 *
 * A `scale` is always the number of pixels to a metre.
 */

/** Wide screens: the cards begin at this height of the jeepney, in metres. */
const CARDS_TOP = 1.3;

/** The upper edge of the screens, in metres. */
const SCREENS_TOP = SCREEN.y + SCREEN.height / 2;

/** Wide screens: from the left edge of the first screen to the middle of the second, in metres. */
const FIRST_TO_MIDDLE = 1.275;

/** Tall screens: the picture goes down to this height of the jeepney, in metres. */
const PICTURE_FOOT = 1.2;

export function fitProjects(page: Page): void {
  if (wide.matches) {
    fitWide(page);
  } else {
    fitTall(page);
  }
}

/** On a wide screen all three windows are in the picture, and each card stands under its own. */
function fitWide(page: Page): void {
  const { width, height } = layout;
  const shot = cameras.wide[4];
  /** The largest scale: the three windows may fill 82% of the width. */
  const most = (width * 0.82) / shot.w;
  /** Where the picture begins: 6 pixels below the heading. */
  const belowHeading = () => copyHeight(page, 4) + 6;

  // No card is tried on with less than 200 pixels to the metre: it would only get higher.
  const scaleFor = (cut: number) =>
    largestFit(most, 200, (one) => {
      placeCards(page, shot, one);
      // 22 pixels stay free below the cards.
      return (height - belowHeading() - tallestCard(page) - 22) / (cut - CARDS_TOP);
    });

  // In a low window the heading gives way, as in Experience: the menu still underlines its name.
  const { classList } = page.copies[4];
  classList.remove('tight');
  classList.toggle('tight', scaleFor(LOWEST_CUT) < LARGE_ENOUGH * most);
  const head = belowHeading();
  const { top, scale } = chooseCut(scaleFor);

  // The camera looks at the middle window. The first card begins where the heading does.
  const left = parseFloat(getComputedStyle(page.fronts[4]).paddingLeft);
  shot.cx = (left + FIRST_TO_MIDDLE * scale) / width;
  shot.cy = (head + (top - shot.y) * scale) / height;
  shot.bw = (shot.w * scale) / width;
  placeCards(page, shot, scale);
  page.shotList.style.top = `${head + (top - CARDS_TOP) * scale}px`;
}

/** Puts each card under its window, as wide as the screen in it. */
function placeCards(page: Page, shot: Shot, scale: number): void {
  const cardWidth = `${SCREEN.width * scale}px`;
  page.shots.forEach((card, i) => {
    const left = BAYS[i] - SCREEN.width / 2 - shot.x;
    card.style.left = `${shot.cx * layout.width + left * scale}px`;
    card.style.width = cardWidth;
    // The size of the title follows from this one, in `sections/projects/projects.css`.
    card.style.setProperty('--card', cardWidth);
    letReach(card, (SCREENS_TOP - CARDS_TOP) * scale);
  });
}

/**
 * On a tall screen the camera goes from window to window, so only one of them has to fit. Its card
 * stays at the foot of the screen, where the stylesheet puts it.
 */
function fitTall(page: Page): void {
  const { width, height } = layout;
  const shot = cameras.tall[4];
  for (const card of page.shots) {
    card.style.left = '';
    card.style.width = '';
  }
  page.shotList.style.top = '';

  const head = copyHeight(page, 4);
  const room = height - head - paddingBelow(page, 4) - tallestCard(page);
  // A window takes 0.9 metres and fills 92% of the width, as in the close-up in `cameras.ts`.
  const most = (0.92 * width) / 0.9;
  const { top, scale } = chooseCut((cut) => Math.min(most, room / (cut - PICTURE_FOOT)));

  closeUp.cy = (head + (top - shot.y) * scale) / height;
  // The camera stands back until so many metres fit into the part of the screen that is `bh` high.
  shot.h = (shot.bh * height) / scale;

  const screenTop = head + (top - SCREENS_TOP) * scale;
  for (const card of page.shots) {
    letReach(card, height - paddingBelow(page, 4) - card.offsetHeight - screenTop);
  }
}

/** The link on a card reaches so many pixels further up, over the picture in the window. */
function letReach(card: HTMLElement, pixels: number): void {
  card.style.setProperty('--reach', `${pixels}px`);
}

function tallestCard({ shots }: Page): number {
  return Math.max(...shots.map((card) => card.offsetHeight));
}
