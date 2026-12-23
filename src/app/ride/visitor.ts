import { approach } from './maths';
import { calm } from './media';
import type { Page } from './page';

/** How soon the picture follows the pointer; see `approach`. */
const FOLLOWS = 5;

/** What the visitor does with the pointer, as far as the picture answers to it. */
export interface Visitor {
  /** The pointer across the window and down it, from -1 to 1 each. The picture follows it softly. */
  readonly x: number;
  readonly y: number;
  /** 1 while the pointer or the focus is on "Email me": the brake lights glow. */
  readonly brake: number;
  /** Follows the pointer for `dt` seconds. */
  follow(dt: number): void;
}

/** `wake`: keeps the ride drawing for some milliseconds. `signal` ends the watching. */
export function watchVisitor(
  page: Page,
  wake: (milliseconds?: number) => void,
  signal: AbortSignal,
): Visitor {
  const options = { signal, passive: true };
  const pointer = { x: 0, y: 0 };
  const visitor = {
    x: 0,
    y: 0,
    brake: 0,
    follow(dt: number) {
      visitor.x = approach(visitor.x, pointer.x, FOLLOWS, dt);
      visitor.y = approach(visitor.y, pointer.y, FOLLOWS, dt);
    },
  };

  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse' && !calm.matches) {
        // `layout` will not do here: it is empty until the ride has measured the page.
        pointer.x = (event.clientX / innerWidth) * 2 - 1;
        pointer.y = (event.clientY / innerHeight) * 2 - 1;
        wake(700);
      }
    },
    options,
  );

  const press = (value: number) => () => {
    visitor.brake = value;
    wake();
  };
  for (const element of page.brakes) {
    element.addEventListener('pointerenter', press(1), options);
    element.addEventListener('focus', press(1), options);
    element.addEventListener('pointerleave', press(0), options);
    element.addEventListener('blur', press(0), options);
  }
  return visitor;
}
