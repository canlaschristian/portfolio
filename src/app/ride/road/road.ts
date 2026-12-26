import { Group } from 'three';
import { smoothstep } from '../maths';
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
      // There is a road only while some of the ground of Experience is on the screen.
      const [, , comes, leaves] = f.ground;
      world.visible = comes > 0.02 && leaves < 0.98;
      if (world.visible) {
        const there = whatIsThere(f);
        surface.update(f);
        years.update(there.years);
        arches.update(f, there.arches);
        crowd.update(f, there.people);
      }
    },
    lay() {
      years.lay(wide.matches);
    },
  };
}

/**
 * How much there is of everything on the ground of Experience, 0 to 1. It comes with the picture. But
 * when a swipe takes the ground away before the picture has moved on, it leaves with the ground.
 */
export function whatIsThere({ x2, x3, ground }: Pick<Frame, 'x2' | 'x3' | 'ground'>): {
  readonly years: number;
  readonly arches: number;
  readonly people: number;
} {
  const [, , comes, leaves] = ground;
  const here = Math.min(x2, comes);
  const gone = Math.max(x3, leaves);
  const standing = smoothstep(0.25, 0.55, here);
  return {
    years: smoothstep(0.3, 0.9, here) * (1 - smoothstep(0, 0.4, gone)),
    arches: standing * (1 - smoothstep(0.5, 0.74, gone)),
    people: standing * (1 - smoothstep(0.15, 0.38, gone)),
  };
}
