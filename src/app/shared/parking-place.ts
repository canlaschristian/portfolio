import { capHeight } from './giant-words';
import { WIDE } from './media';

/** Where the jeepney stands on the first screen. */
export interface ParkingPlace {
  /** Whether the screen is laid out for a landscape window, and how high it is. */
  readonly wide: boolean;
  readonly height: number;
  /** Pixels to the metre. */
  readonly scale: number;
  /** Where the point is that the camera looks at, in pixels from the section's top left corner. */
  readonly x: number;
  readonly y: number;
  /** Whether the giant word stands next to the text instead of above it. */
  readonly beside: boolean;
  /** On a tall screen: the heights between which the jeepney has to fit. */
  readonly space: { readonly from: number; readonly to: number };
}

/**
 * Finds the place where the jeepney covers as little of the giant word as possible, and never the
 * text. The camera of the ride and the picture that stands in for the jeepney both use it, so one
 * can take the place of the other.
 */
export function parkingPlace(hero: HTMLElement): ParkingPlace {
  const view = hero.ownerDocument.defaultView!;
  const front = hero.querySelector<HTMLElement>('.front')!;
  const copy = front.querySelector('.copy')!.getBoundingClientRect();
  const width = hero.ownerDocument.documentElement.clientWidth;
  const height = front.offsetHeight;
  const word = capHeight(hero);
  const wide = view.matchMedia(WIDE).matches;
  const beside = hero.classList.contains('beside');
  // Not from the top of the section: while somebody is further down, the text hangs lower in it.
  const space = { from: 58 + word * 0.84, to: copy.top - front.getBoundingClientRect().top - 6 };
  const screen = { wide, height, beside, space };

  // A phone held sideways: beside the text.
  if (view.innerHeight < 520) {
    const scale = Math.min(72, width * 0.085);
    const x = width - 12 - 2.9 * scale;
    const bottom = hero.getBoundingClientRect().height;
    return { ...screen, scale, x, y: bottom - 16 - 1.45 * scale };
  }

  // A tall screen: between the word and the text.
  if (!wide) {
    const scale = Math.min(Math.max(80, space.to - space.from) / 2.85, (width * 0.97) / 4.78);
    return { ...screen, scale, x: width / 2, y: (space.from + space.to) / 2 };
  }

  if (beside) {
    const scale = Math.min((height * 0.56) / 3.1, (width * 0.615) / 5.2);
    return { ...screen, scale, x: 0.64 * width, y: 0.7 * height };
  }

  // A wide screen: the name board climbs a fifth of the way into the word and ends just before the
  // L, the nose stops 18 pixels short of the text, and the wheels stay on the screen.
  const end = width * 0.538;
  const scale = Math.min(
    (copy.left - 68) / 5.42,
    (end - 45) / 4.48,
    (height - 72 - 0.834 * word) / 2.903,
  );
  return {
    ...screen,
    scale,
    x: Math.min(copy.left - 18 - 3.07 * scale, end - 5 - 2.13 * scale),
    y: 58 + 0.834 * word + 1.389 * scale,
  };
}
