import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { BAYS } from '../cameras';
import { HALF_WIDTH } from '../jeepney/dimensions';
import { smoothstep } from '../maths';
import type { Page } from '../page';
import { paintedTexture } from '../painting';
import type { Frame, Jeepney, Stage } from '../types';
import { fitProjects } from './fit';
import { showPhoto } from './photo';
import { rainCovers } from './rain-covers';
import { SCREEN, SCREENS, behindGlass } from './screens';
import { COVERS_DOWN } from './timing';

/*
 * Projects: three windows of the jeepney with a screen in each, behind rain covers that roll up one
 * after another.
 */

export interface ProjectWindows {
  update(f: Frame): void;
  /** Fits the picture to the text. For when the page has been measured. */
  lay(): void;
  /** Resolves when there is nothing more to come from the network. */
  readonly photos: Promise<unknown>;
}

export function projectWindows(stage: Stage, jeepney: Jeepney, page: Page): ProjectWindows {
  const covers = rainCovers(stage, jeepney);
  const photos: Promise<void>[] = [];
  const screens = SCREENS.map((content, i) => {
    const isPhoto = typeof content === 'string';
    const paint = behindGlass(isPhoto ? () => undefined : content);
    const picture = paintedTexture(SCREEN.width, SCREEN.height, paint, 1150);
    if (isPhoto) {
      photos.push(showPhoto(picture, content));
    }
    const screen = new Mesh(
      new PlaneGeometry(SCREEN.width, SCREEN.height),
      // A screen shines by itself, so the light of the scene does not change its colours.
      new MeshBasicMaterial({ map: picture, toneMapped: false }),
    );
    screen.position.set(BAYS[i], SCREEN.y, HALF_WIDTH + 0.028);
    return screen;
  });
  jeepney.body.add(...screens);

  return {
    update(f) {
      covers.update(f);
      for (const screen of screens) {
        screen.visible = f.x3 > COVERS_DOWN;
      }
      stepBack(jeepney, f);
    },
    lay() {
      fitProjects(page);
    },
    photos: Promise.all(photos),
  };
}

/**
 * While the projects are on show, the side of the jeepney steps back, so that the screens are the
 * brightest thing in the picture. It stands in a soft shade. The words on the band sink into the
 * yellow, so that they no longer look like titles over the windows. And the name on the panel makes
 * room for the cards.
 */
function stepBack({ painted, materials }: Jeepney, { x3, x4 }: Frame): void {
  const shade = smoothstep(0.4, 0.95, x3) * (1 - smoothstep(0, 0.45, x4));
  const { band, side, hush, name } = painted;
  for (const { material } of [band, side]) {
    material.color.setScalar(1 - 0.16 * shade);
  }
  for (const material of [materials.steel, materials.quilt]) {
    material.envMapIntensity = 1 - 0.2 * shade;
  }
  hush.visible = shade > 0;
  hush.material.opacity = 0.8 * shade;
  name.visible = shade < 1;
  name.material.opacity = 1 - shade;
}
