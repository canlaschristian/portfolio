import type { Bystander } from '../people/bystanders';
import { STOPS } from '../route';
import { besideRoad } from './beside-road';

/** How many people wait at each stop. What they wear is in `people/cast.ts`, in the same order. */
const HOW_MANY: readonly number[] = [3, 0, 2, 0, 3];

/**
 * Where they stand: on the right of the road, just before the place where the jeepney halts. Every
 * second one stands a step further back.
 */
export function waitingPlaces(): readonly Bystander[] {
  return STOPS.flatMap((stop, i) =>
    Array.from({ length: HOW_MANY[i] }, (_, order) => ({
      ...besideRoad(stop.at - 2.3 + order * 0.62, 2.45 + (order % 2) * 0.3),
      stop: stop.at,
      order,
    })),
  );
}
