import { Group, Texture } from 'three';
import { nextTask } from '../three-helpers';
import type { Jeepney } from '../types';
import { addBoards, addSmallPrint } from './boards';
import { addCabin } from './cabin';
import { addChassis } from './chassis';
import { modellingKit } from './kit';
import { paintSides } from './livery';
import { jeepneyMaterials } from './materials';
import { addNose } from './nose';
import { pressedQuilt } from './quilt';
import { addBodyRibbons } from './ribbons';
import { addRoof } from './roof';

/**
 * A stainless-steel jeepney, modelled in code. Measures are in metres: +x is the front, y is up,
 * and +z is the right-hand side.
 *
 * It takes a moment, so there is a breath after each part. `env`: the studio, which it reflects.
 */
export async function buildJeepney(env: Texture): Promise<Jeepney> {
  const quilt = pressedQuilt();
  const materials = jeepneyMaterials(env, quilt);

  // The chassis stands on the road. The car above it leans on its springs, and the roof lifts off.
  const root = new Group();
  const car = new Group();
  const chassis = new Group();
  const body = new Group();
  const roof = new Group();
  root.add(car, chassis);
  car.add(body, roof);

  const wheels = addChassis(chassis, materials);
  await nextTask();

  const kit = modellingKit(body);
  addNose(kit, materials);
  await nextTask();
  addCabin(kit, materials);
  addBodyRibbons(body, materials.ribbon);
  kit.finish();
  await nextTask();

  const bulbs = addRoof(roof, materials);
  await nextTask();

  addBoards(body, roof, materials);
  const painted = paintSides(body, roof, materials, quilt.shade);
  addSmallPrint(body, materials);

  return { root, car, body, roof, wheels, materials, painted, bulbs };
}
