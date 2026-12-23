import { Camera, Group, Vector3 } from 'three';
import { layout } from '../layout';
import { clamp } from '../maths';
import type { Page } from '../page';
import { vec } from '../three-helpers';
import type { Frame } from '../types';
import { currentLabel, labelStrengths } from './timing';

/** Where on the jeepney each label points: just above the heads of those who have the fare then. */
const SPOTS = [vec(-2.68, 2.2, 0.66), vec(-0.34, 1.95, -0.66), vec(1, 1.9, -0.46)];

/**
 * The labels App, API and Database are part of the page, not of the picture, but they follow the
 * jeepney. So they need the camera as it is when the frame is drawn.
 */
export function fareLabels(page: Page, car: Group): (f: Frame, camera: Camera) => void {
  const labels = SPOTS.map((spot, i) => {
    const element = page.labels[i];
    return { element, bubble: element.querySelector('span')!, spot };
  });
  const point = new Vector3();

  return (f, camera) => {
    const current = currentLabel(f);
    const strengths = labelStrengths(f);
    labels.forEach(({ element, bubble, spot }, i) => {
      element.classList.toggle('on', i === current);
      element.style.opacity = `${strengths[i]}`;
      if (strengths[i] <= 0) {
        return;
      }
      const { x, y } = car.localToWorld(point.copy(spot)).project(camera);
      const width = bubble.offsetWidth;
      /** From the left end of the label to its point, as in the stylesheet. */
      const tip = i < 2 ? width / 2 : 20;
      // It never comes closer than 8 pixels to the sides of the window.
      const left = clamp(((x + 1) / 2) * layout.width, tip + 8, layout.width - 8 - width + tip);
      const top = ((1 - y) / 2) * layout.tallHeight;
      element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    });
  };
}
