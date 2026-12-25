import { lettersArrived } from '../shared/letters';
import { Engine, RideServices } from './engine';
import { followPage } from './follow-page';
import { layout } from './layout';
import { short } from './media';
import { surviveMemoryLoss, watchMemory } from './memory-loss';
import type { Page } from './page';
import { buildScenery } from './scenery';
import { createRenderer, makeStage, prepare } from './studio/stage';
import { restOnPictures } from './swipe';

/** For stills, while developing. */
export interface RideControls {
  /** Shows a moment: a section, how far through it, and how far into the change to the next one. */
  to(section: number, through?: number, change?: number): string;
}

/** How long to wait for the letters, which are painted on the jeepney, in milliseconds. */
const LETTERS_WAIT = 3500;

/** When this much time has passed since the page was asked for, somebody should see a jeepney at last. */
const SLOW = 2600;

/**
 * Builds the ride, and starts it at the place where the visitor is. Resolves to `null` if this
 * browser turns out not to be able to draw it. `signal` ends it.
 *
 * The page can be read all the while: nothing on it changes before everything is ready, and before
 * nobody moves it any more. `pageStandsStill` waits for that.
 */
export async function startRide(
  page: Page,
  services: RideServices,
  pageStandsStill: () => Promise<void>,
  signal: AbortSignal,
): Promise<RideControls | null> {
  await hasPainted(); // The text comes first.
  const gl = createRenderer(page.canvas);
  if (!gl) {
    return null;
  }
  const memoryIsWhole = watchMemory(page.canvas, signal);
  await Promise.race([lettersArrived(document), wait(LETTERS_WAIT)]);

  const stage = await makeStage(gl);
  const scenery = await buildScenery(stage, page);
  if (performance.now() > SLOW) {
    // Nothing can be painted while the shaders compile, so the picture is put up before that.
    await services.standIn.show();
    await hasPainted();
  }
  if (!(await prepare(stage))) {
    return null;
  }

  const engine = new Engine(page, stage, scenery, services, signal);
  if (!short.matches) {
    await engine.rehearse();
  }
  await memoryIsWhole(stage);
  await pageStandsStill();
  if (signal.aborted) {
    return null;
  }

  // Up to here the page has been the plain one, and nobody but `journey` has looked after it. Now it
  // turns into the ride, all in one go, so that nobody ever sees a page that is half of each.
  const { journey } = services;
  restOnPictures(page, signal);
  journey.board(engine);
  engine.measure();
  if (!short.matches) {
    journey.bring();
    layout.scroll = scrollY;
    engine.appear();
  }
  engine.start();
  void scenery.photos.then(() => engine.wake()); // They may come late, when nothing moves any more.
  followPage(page, engine, journey, signal);
  surviveMemoryLoss(page, stage, () => !short.matches && engine.draw(), signal);

  return {
    to: (section, through = 0, change = 0) => engine.show([section, through, change]),
  };
}

/** Resolves when the browser has really put something on the screen. */
function hasPainted(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
