import { lettersArrived } from '../shared/letters';
import { hasPainted, wait } from '../shared/waiting';
import { Engine, RideServices } from './engine';
import { short } from './media';
import { surviveMemoryLoss, watchMemory } from './memory-loss';
import type { Page } from './page';
import { buildScenery } from './scenery';
import { createRenderer, makeStage, prepare } from './studio/stage';
import { takeOver } from './take-over';

/** For stills, while developing. */
export interface RideControls {
  /** Shows a moment: a section, how far through it, and how far into the change to the next one. */
  to(section: number, through?: number, change?: number): string;
  /** Shows the opening after so many milliseconds. */
  opening(milliseconds: number): void;
}

/**
 * How long to wait for the letters, which are painted on the jeepney, and for the pictures of the
 * projects, in milliseconds. The ride can do without either.
 */
const PATIENCE = 3500;

/**
 * Builds the ride, and starts it at the place where the visitor is. Resolves to `null` if this
 * browser turns out not to be able to draw it. `signal` ends it.
 *
 * Nothing on the page changes before everything is ready: see `takeOver`, which also needs
 * `pageStandsStill`. `loading` hears of every part that has arrived. The first of the five was the
 * app, and this file is the second.
 */
export async function startRide(
  page: Page,
  services: RideServices,
  pageStandsStill: () => Promise<void>,
  signal: AbortSignal,
): Promise<RideControls | null> {
  const { loading } = services;
  loading.partArrived();
  await hasPainted(); // The text comes first.
  const gl = createRenderer(page.canvas);
  if (!gl) {
    return null;
  }
  const memoryIsWhole = watchMemory(page.canvas, signal);
  await Promise.race([lettersArrived(document), wait(PATIENCE)]);

  const stage = await makeStage(gl);
  loading.partArrived();
  const scenery = await buildScenery(stage, page);
  loading.partArrived();
  if (!(await prepare(stage))) {
    return null;
  }
  await Promise.race([scenery.photos, wait(PATIENCE)]);
  loading.partArrived();

  const engine = new Engine(page, stage, scenery, services, signal);
  if (!short.matches) {
    await engine.rehearse();
  }
  await memoryIsWhole(stage);
  surviveMemoryLoss(page, stage, () => !short.matches && engine.draw(), signal);
  if (!(await takeOver(page, engine, services, pageStandsStill, signal))) {
    return null;
  }
  void scenery.photos.then(() => engine.wake()); // They may still come, when nothing moves any more.

  return {
    to: (section, through = 0, change = 0) => engine.show([section, through, change]),
    opening: (milliseconds) => engine.film(milliseconds),
  };
}
