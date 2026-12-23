import { smoothstep } from '../maths';
import type { Page } from '../page';
import { COIN } from '../people/fare-way';
import type { Frame, Jeepney, Stage } from '../types';
import { fareLabels } from './labels';
import { TokenLook, token } from './token';

/*
 * What I do, told by the fare: a coin goes forward from hand to hand to the driver, and the change
 * comes back the same way. The hands themselves are in `people/`.
 */

/** The coin that pays, and the two coins that come back. */
const FARE: TokenLook = { mark: '{ }', metal: '#ffc93d', ink: '#7a4a00', radius: COIN };
const CHANGE: TokenLook = { mark: '✓', metal: '#dfe4ea', ink: '#39404d', radius: 0.105 };

export function fare(stage: Stage, { car }: Jeepney, page: Page) {
  const coin = token(stage, FARE);
  const change = [token(stage, CHANGE), token(stage, CHANGE)];
  car.add(coin.mesh, ...change.map(({ mesh }) => mesh));

  return {
    update(f: Frame): void {
      const seen = smoothstep(0.96, 1, f.x0) * (1 - smoothstep(0, 0.05, f.x1));
      const inTray = smoothstep(5.5, 5.95, f.go);
      const outOfTray = smoothstep(0.05, 0.5, f.back);
      const [first, second] = change;
      coin.show(f.coin, f.shot, seen * (1 - inTray));
      first.show(f.coin, f.shot, seen * outOfTray, -0.062);
      second.show(f.coin, f.shot, seen * outOfTray, 0.062, 0.035);
    },

    /** Moves the three labels. It runs last, when the camera is in its place. */
    label: fareLabels(page, car),
  };
}
