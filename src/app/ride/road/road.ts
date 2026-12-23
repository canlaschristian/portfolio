import { Group } from 'three';
import { wide } from '../media';
import type { Page } from '../page';
import { bystanders } from '../people/bystanders';
import type { Frame, Jeepney, Stage } from '../types';
import { townArches } from './arch';
import { groundPainter } from './ground';
import { roadSurface } from './surface';
import { waitingPlaces } from './waiting';
import { paintedYears } from './years';

/*
 * Experience: one road through five towns, one for each job. Every town has a colour of its own, an
 * arch with its name, and the year of the job painted on the ground. At some of them people wait.
 */

export interface Road {
  /** Gives the ground and the menu of the page their colours. `d3`: how far through the section. */
  paint(d3: number): void;
  update(f: Frame): void;
  /** Moves the years to where the text leaves room for them. For when the page has been measured. */
  lay(): void;
}

export function road(stage: Stage, jeepney: Jeepney, page: Page): Road {
  const surface = roadSurface(stage.gl);
  const years = paintedYears();
  const arches = townArches(stage, jeepney);
  const crowd = bystanders(stage, waitingPlaces());

  const world = new Group();
  world.add(surface.group, years.group, arches.group, crowd.group);
  stage.scene.add(world);

  return {
    paint: groundPainter(page),
    update(f) {
      // There is a road only while some of Experience is on the screen.
      world.visible = f.x2 > 0.02 && f.x3 < 0.98;
      if (world.visible) {
        surface.update(f);
        years.update(f);
        arches.update(f);
        crowd.update(f);
      }
    },
    lay() {
      years.lay(wide.matches);
    },
  };
}
