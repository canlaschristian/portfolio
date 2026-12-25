import { fitCameras } from './cameras';
import { loadCargo } from './cargo/cargo';
import { fare } from './fare/fare';
import { buildJeepney } from './jeepney/jeepney';
import { tallestJob } from './measure';
import { pose } from './motion';
import type { Page } from './page';
import { passengers } from './people/passengers';
import { projectWindows } from './projects/windows';
import { road } from './road/road';
import { lights } from './studio/lights';
import { nextTask } from './three-helpers';
import type { Frame, Jeepney, Stage } from './types';

/** Everything that is drawn. */
export interface Scenery {
  readonly jeepney: Jeepney;
  /** Fits everything to the window, which has to be measured first. */
  lay(): void;
  /** Moves everything to where it is in this frame. */
  update(f: Frame): void;
  /**
   * Does the same for the parts of it that are not in the picture but on the page: the colours of
   * the ground, and the labels of the fare. For when the camera is in its place.
   */
  updatePage(f: Frame): void;
  /** Resolves when the pictures that come from the network are in their places. */
  readonly photos: Promise<unknown>;
}

/**
 * Builds the jeepney with all that is in it and on it, the road, and the light. There is a breath
 * between the parts, so that a tap or a swipe is answered at once meanwhile.
 */
export async function buildScenery(stage: Stage, page: Page): Promise<Scenery> {
  const jeepney = await buildJeepney(stage.env);
  stage.scene.add(jeepney.root);
  await nextTask();
  const light = lights(stage, jeepney);
  await nextTask();
  const crew = passengers(stage, jeepney, page);
  const coin = fare(stage, jeepney, page);
  await nextTask();
  const cargo = await loadCargo(stage, jeepney);
  const windows = projectWindows(stage, jeepney, page);
  await nextTask();
  const route = road(stage, jeepney, page);

  return {
    jeepney,

    lay() {
      route.lay();
      fitCameras(page, tallestJob(page), page.shots[0].offsetHeight);
      crew.lay();
      windows.lay();
    },

    update(f) {
      pose(jeepney, f);
      crew.update(f);
      cargo.update(f); // After `pose`: what lands on the roof pushes the body down from there.
      coin.update(f);
      windows.update(f);
      route.update(f);
      light.update(f);
    },

    updatePage(f) {
      route.paint(f.d3);
      coin.label(f, stage.camera);
    },

    photos: windows.photos,
  };
}
