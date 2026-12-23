import { BAYS, cameras, closeUp } from '../cameras';
import { layout } from '../layout';
import { clamp } from '../maths';
import { wide } from '../media';
import { Page, copyHeight, paddingBelow } from '../page';
import type { Shot } from '../types';
import { chooseCut } from './cuts';
import { SCREEN } from './screens';

/*
 * Fits the picture of Projects to its text. The heading lies over the top of the picture, and the
 * cards stand at its foot. This moves the camera until the jeepney fills the room between them.
 *
 * A `scale` is always the number of pixels to a metre.
 */

/** Wide screens: the cards begin at this height of the jeepney, in metres. */
const CARDS_TOP = 1.3;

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
  /** Where the picture begins: 6 pixels below the heading. */
  const head = copyHeight(page, 4) + 6;
  /** The largest scale: the three windows may fill 82% of the width. */
  const most = (width * 0.82) / shot.w;

  /**
   * The cards are as wide as the windows, and in a narrower card the text may need another line. So
   * the size of the picture changes the height of the cards, and that changes the room for the
   * picture. Trying them on three times settles it.
   */
  const scaleFor = (top: number): number => {
    let scale = most;
    let fitting = most;
    for (let n = 0; n < 3; n++) {
      placeCards(page, shot, scale);
      // 22 pixels stay free below the cards.
      fitting = (height - head - tallestCard(page) - 22) / (top - CARDS_TOP);
      // No card is tried on with less than 200 pixels to the metre: it would only get higher.
      scale = clamp(fitting, 200, most);
    }
    return Math.min(scale, fitting);
  };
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
}

function tallestCard({ shots }: Page): number {
  return Math.max(...shots.map((card) => card.offsetHeight));
}
