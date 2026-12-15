import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';
import { FINE_POINTER } from './media';
import { Motion } from './motion';

/*
 * Both effects listen to `pointermove` by hand, not through `host`: the pointer moves
 * on every frame and nothing in a template depends on where it is.
 */

/**
 * A soft light that follows the pointer across a card. The directive only reports where
 * the pointer is, as `--mx` and `--my`; `.spot` in styles.css draws the light.
 */
@Directive({
  selector: '[appSpotlight]',
  host: { class: 'spot' },
})
export class Spotlight {
  constructor() {
    const card = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!inject(FINE_POINTER)) {
      return;
    }

    afterNextRender(() => {
      card.addEventListener(
        'pointermove',
        (event) => {
          const box = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${event.clientX - box.left}px`);
          card.style.setProperty('--my', `${event.clientY - box.top}px`);
        },
        { passive: true },
      );
    });
  }
}

/** How far the button follows the pointer, as a share of the pointer's distance from its centre. */
const PULL_X = 0.16;
const PULL_Y = 0.28;
/** The lift a primary button has while hovered; the lean is added to it. */
const HOVER_LIFT = 2;

const tenths = (value: number) => Math.round(value * 10) / 10;

/** Makes a button lean towards the pointer while it is hovered. */
@Directive({
  selector: '[appMagnet]',
})
export class Magnet {
  constructor() {
    const button = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const motion = inject(Motion);
    if (!inject(FINE_POINTER)) {
      return;
    }

    afterNextRender(() => {
      button.addEventListener('pointermove', (event) => {
        if (!motion.on()) {
          return;
        }
        const box = button.getBoundingClientRect();
        const x = event.clientX - (box.left + box.width / 2);
        const y = event.clientY - (box.top + box.height / 2);
        button.style.transform = `translate(${tenths(x * PULL_X)}px, ${tenths(y * PULL_Y - HOVER_LIFT)}px)`;
      });
      button.addEventListener('pointerleave', () => (button.style.transform = ''));
    });
  }
}
