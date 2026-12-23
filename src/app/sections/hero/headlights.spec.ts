import { PerspectiveCamera, Vector3 } from 'three';
import { useMedia } from '../../../testing/fake-media';
import { aimCamera, cameras, fitCameras } from '../../ride/cameras';
import { layout } from '../../ride/layout';
import type { Page } from '../../ride/page';
import { ARRIVE, driveIn } from '../../ride/route';
import type { Frame } from '../../ride/types';
import { WIDE } from '../../shared/media';
import { parkingPlace } from '../../shared/parking-place';
import { farHeadlights } from './headlights';

/** The first screen, 1440 by 900 pixels, with the text on the right. */
function openFirstScreen(): HTMLElement {
  document.body.innerHTML = `
    <section id="top" style="--cap: 380px">
      <div class="front"><div class="copy"></div></div>
    </section>`;
  vi.stubGlobal('innerHeight', 900);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1440);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(900);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.className === 'copy'
      ? new DOMRect(930, 560, 432, 280)
      : new DOMRect(0, 0, 1440, 900);
  });
  return document.querySelector('section')!;
}

describe('farHeadlights', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('shine where the headlights of the jeepney are when it starts its drive', () => {
    useMedia(WIDE);
    const hero = openFirstScreen();
    const drawn = farHeadlights(parkingPlace(hero));

    // The same moment in the ride.
    Object.assign(layout, { width: 1440, height: 900, tallHeight: 900 });
    fitCameras({ sections: Array(6).fill(hero) } as unknown as Page, 0, 0);
    const camera = new PerspectiveCamera();
    const still = { x0: 0, x1: 0, x2: 0, x3: 0, x4: 0, turn: 0 };
    aimCamera(camera, { ...still, shot: cameras.wide[0], watched: driveIn(0) } as Frame, 0, 0);

    const { x, z, heading } = driveIn(ARRIVE);
    // Half way between the two headlights; see `headHalo` in `ride/studio/lamps.ts`.
    const lamps = new Vector3(2.9, 1.03, 0).applyAxisAngle(new Vector3(0, 1, 0), -heading);
    const seen = lamps.add(new Vector3(x, 0, z)).project(camera);

    expect(Math.abs(drawn.x - ((seen.x + 1) / 2) * 1440)).toBeLessThan(1);
    expect(Math.abs(drawn.y - ((1 - seen.y) / 2) * 900)).toBeLessThan(1);
  });
});
