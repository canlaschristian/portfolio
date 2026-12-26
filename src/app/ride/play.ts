import type { Object3D, PerspectiveCamera } from 'three';
import { HALTS } from '../shared/places';
import type { Sounds } from '../shared/sounds';
import { layout, positionOf } from './layout';
import { approach, clamp, smoothstep } from './maths';
import { calm } from './media';
import { rock } from './motion';
import { Page } from './page';
import { stillThere } from './text';
import { vec } from './three-helpers';
import type { Frame } from './types';

/*
 * Things to play with: the jeepney on the first screen is a horn, and it turns when it is dragged.
 * The cord in the menu rings a bell.
 */

/** What the visitor is doing with the jeepney at a moment. */
export type Play = Pick<Frame, 'beep' | 'near' | 'turn' | 'ring'>;

export interface Toys {
  /** `dt`: seconds since the last frame. */
  now(dt: number): Play;
  /** The page has been measured again, and the jeepney may stand somewhere else now. */
  lay(): void;
  /** Lays the button of the horn over the jeepney. Needs the camera of this frame. */
  placeHorn(f: Frame): void;
  /** The cord was pulled. */
  ring(): void;
}

/** A drag of fewer pixels than this is still a press of the horn. */
const DRAGGED = 8;

/** How far the jeepney turns each way, in degrees, and how far for a drag across the whole window. */
const TURN = { left: -28, right: 42, perWindow: 110 };

/** The corners of a box round the jeepney, in metres. */
const BOX = { x: [-2.9, 3.05], y: [0.02, 2.42], z: [-1, 1] };

/** The mouth of the horn on the far side: the label of the button starts there. */
const MOUTH = [2.74, 1.34, -0.36] as const;

/**
 * `jeepney`: all of it, not the part that sways, or the label of the horn would be put too low while
 * the jeepney brakes. `wake`: keeps the ride drawing for some milliseconds.
 * `signal`: ends all this.
 */
export function play(
  page: Page,
  camera: PerspectiveCamera,
  jeepney: Object3D,
  sounds: Sounds,
  wake: (milliseconds?: number) => void,
  signal: AbortSignal,
): Toys {
  const { horn, words } = page;
  let beepAt = -Infinity;
  let ringAt = -Infinity;
  let near = 0;

  const listen = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window,
    types: readonly K[],
    listener: (event: HTMLElementEventMap[K]) => void,
  ) => {
    for (const type of types) {
      // The browser calls it with an event of the type that it is asked for.
      target.addEventListener(type, listener as EventListener, { signal, passive: true });
    }
  };

  /* The horn. */

  listen(horn, ['click'], () => {
    const now = performance.now();
    if (now - beepAt < 750 || now - turnedAt < 60) {
      return;
    }
    beepAt = now;
    sounds.horn();
    hop(words.hero, true);
    if (!calm.matches) {
      rock(0.34);
    }
    horn.classList.add('loud');
    setTimeout(() => horn.classList.remove('loud'), 700);
    wake(1500);
  });
  listen(horn, ['pointerenter', 'focus'], () => {
    near = 1;
    wake();
  });
  listen(horn, ['pointerleave', 'blur'], () => {
    near = 0;
    wake();
  });

  /* A sideways drag turns the jeepney, and it swings back when it is let go. */

  let drag: { readonly pointer: number; readonly from: number; far: number } | null = null;
  let turn = 0;
  let turnTo = 0;
  let turnedAt = -Infinity;

  listen(horn, ['pointerdown'], (event) => {
    if (!calm.matches && event.button === 0) {
      drag = { pointer: event.pointerId, from: event.clientX, far: 0 };
    }
  });
  listen(window, ['pointermove'], (event) => {
    if (event.pointerId !== drag?.pointer) {
      return;
    }
    const dx = event.clientX - drag.from;
    drag.far = Math.max(drag.far, Math.abs(dx));
    if (drag.far >= DRAGGED) {
      horn.classList.add('held');
      turnTo = clamp((dx / Math.min(layout.width, 900)) * TURN.perWindow, TURN.left, TURN.right);
      wake(300);
    }
  });
  listen(window, ['pointerup', 'pointercancel'], (event) => {
    if (event.pointerId !== drag?.pointer) {
      return;
    }
    if (drag.far >= DRAGGED) {
      turnedAt = performance.now();
    }
    drag = null;
    turnTo = 0;
    horn.classList.remove('held');
    wake();
  });

  /* The three services look as if they fold open on a phone, so a tap goes to them. */

  page.beats.forEach((beat, i) =>
    listen(beat, ['click'], () => {
      if (!page.root.classList.contains('flat')) {
        const behavior = calm.matches ? 'instant' : 'smooth';
        scrollTo({ top: positionOf(1, HALTS[1][i]), behavior });
      }
    }),
  );

  const corner = vec(0, 0, 0);
  /** Where a point of the jeepney is on the screen, in pixels. */
  const onScreen = (x: number, y: number, z: number) => {
    jeepney.localToWorld(corner.set(x, y, z)).project(camera);
    return {
      x: ((corner.x + 1) / 2) * layout.width,
      y: ((1 - corner.y) / 2) * layout.tallHeight,
    };
  };
  const label = horn.querySelector('span')!;
  let isPlaced = false;

  return {
    now(dt) {
      turn = approach(turn, turnTo, drag ? 16 : 5, dt);
      if (Math.abs(turn - turnTo) > 0.05) {
        wake(100);
      } else {
        turn = turnTo;
      }
      const now = performance.now();
      return {
        beep: loudness((now - beepAt) / 1000),
        near,
        turn,
        ring: 1 - smoothstep(0.15, 1.4, (now - ringAt) / 1000),
      };
    },

    lay() {
      isPlaced = false;
    },

    placeHorn(f) {
      horn.style.opacity = String(stillThere(0, [0, 0.1]));
      if (isPlaced || f.x0 > 0.01) {
        return;
      }
      isPlaced = true;

      const { width } = layout;
      const corners = BOX.x.flatMap((x) =>
        BOX.y.flatMap((y) => BOX.z.map((z) => onScreen(x, y, z))),
      );
      const xs = corners.map((point) => point.x);
      const ys = corners.map((point) => point.y);
      const left = Math.max(6, Math.min(...xs));
      const right = Math.min(width - 6, Math.max(...xs));
      const top = Math.max(64, Math.min(...ys));
      const bottom = Math.max(...ys);
      Object.assign(horn.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${right - left}px`,
        height: `${bottom - top}px`,
      });

      const mouth = onScreen(...MOUTH);
      const text = page.copies[0].getBoundingClientRect().left;
      const end = text > mouth.x ? text : width;
      const start = Math.min(mouth.x + 4, end - label.offsetWidth);
      horn.style.setProperty('--label-x', `${start - left}px`);
      horn.style.setProperty('--label-y', `${mouth.y - top}px`);
      horn.classList.add('set');
    },

    ring() {
      ringAt = performance.now();
      hop(words.contact);
    },
  };
}

/** A wave runs through the letters of a giant word; see `shared/giant-word.css`. */
function hop(word: HTMLElement, backwards = false): void {
  word.classList.remove('wave');
  // Reading the size makes the browser notice, so that the wave starts from the beginning again.
  void word.offsetWidth;
  word.classList.toggle('backwards', backwards);
  word.classList.add('wave');
  setTimeout(() => word.classList.remove('wave'), 1100);
}

/** How much of the horn is left after `t` seconds: two notes, a short one and a long one. */
function loudness(t: number): number {
  if (t > 1) {
    return 0;
  }
  if (calm.matches) {
    return 1 - smoothstep(0.5, 1, t);
  }
  if (t < 0.12) {
    return 1;
  }
  return t < 0.17 ? 0 : 1 - smoothstep(0.47, 0.85, t);
}
