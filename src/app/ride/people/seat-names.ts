import { cameraDistance, shots } from '../cameras';
import { layout } from '../layout';
import { rad } from '../maths';
import { wide } from '../media';
import { Page, copyHeight, paddingBelow } from '../page';
import { SEATS } from './seats';

/*
 * The words of the section Tools. They are ordinary text on the page, but their places go by the
 * jeepney, which the camera sees from straight above there.
 */

/** The number of that section. */
const TOOLS = 2;

/** Puts the names of the sixteen tools next to the seats. */
export function placeSeatNames(page: Page): void {
  const shot = shots()[TOOLS];
  /** Pixels to the metre, at the height of the shoulders. */
  const scale = layout.height / 2 / (Math.tan(rad(shot.fov / 2)) * (cameraDistance(shot) - 0.2));
  const fromLeft = (z: number) => shot.cx * layout.width - z * scale;
  const fromTop = (x: number) => shot.cy * layout.height + (x - shot.x) * scale;

  [...page.kerbSeats, ...page.farSeats].forEach((name, i) => {
    const { x, side } = SEATS[i];
    name.style.top = `${fromTop(x)}px`;
    // The kerb is on the left of the picture. Names on that side end next to the jeepney, and those
    // on the other side begin there.
    if (side > 0) {
      name.style.right = `${layout.width - fromLeft(1.02)}px`;
    } else {
      name.style.left = `${fromLeft(-1.02)}px`;
    }
  });
}

/**
 * The two lines of SAKAY NA, on the left of the names. `share`: how much of the height a line gets.
 * `highest`: how high it may be, compared with the width. `natural`: how wide it is before it is
 * stretched, compared with the size of its letters.
 */
const LINES = [
  { share: 0.42, highest: 0.577, natural: 2.312 },
  { share: 0.58, highest: 1.36, natural: 0.981 },
];

/** Where the first line begins, and how high a line is for its letters. Both as in `tools.css`. */
const TOP = 92;
const LINE_HEIGHT = 0.8;

/** Pixels that stay free: between the lines and above the text, and in front of the names. */
const GAPS_BELOW = 46;
const GAP_BESIDE = 28;

/**
 * Stretches both lines to the same width. The stylesheet reads the size and the stretch of each.
 */
export function fitTwoLines(page: Page): void {
  if (!wide.matches) {
    return;
  }
  const left = parseFloat(getComputedStyle(page.fronts[TOOLS]).paddingLeft);
  const names = Math.min(...page.kerbSeats.map((name) => name.getBoundingClientRect().left));
  const width = Math.min(layout.width * 0.36, names - left - GAP_BESIDE);
  const height =
    layout.height - TOP - copyHeight(page, TOOLS) - paddingBelow(page, TOOLS) - GAPS_BELOW;

  LINES.forEach(({ share, highest, natural }, i) => {
    const size = Math.min(height * share, width * highest) / LINE_HEIGHT;
    page.words.tools.style.setProperty(`--s${i}`, `${size}px`);
    page.words.tools.style.setProperty(`--k${i}`, `${width / (natural * size)}`);
  });
}
