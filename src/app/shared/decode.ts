import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  signal,
} from '@angular/core';
import { Motion } from './motion';
import { RevealObserver } from './reveal';

/** What a letter is shown as before it settles. */
const GLYPHS = '<>/[]{}=+*#_';
/** How long the effect lasts: a fixed part plus a little for every character. */
const BASE_MS = 380;
const PER_CHAR_MS = 22;
/** The unsettled characters change this often, not on every frame, so they can be read as characters. */
const REDRAW_MS = 42;

/**
 * `text` part-way through settling: the first `progress` (0 to 1) of it is final and the
 * rest is still random. Digits stay digits; spaces and dashes stay where they are.
 */
export function scramble(
  text: string,
  progress: number,
  digitsOnly: boolean,
  random: () => number = Math.random,
): string {
  const settled = Math.floor(progress * text.length);
  let result = text.slice(0, settled);
  for (const char of text.slice(settled)) {
    if (/\d/.test(char)) {
      result += Math.floor(random() * 10);
    } else if (digitsOnly || /[\s—·]/.test(char)) {
      result += char;
    } else {
      result += GLYPHS[Math.floor(random() * GLYPHS.length)];
    }
  }
  return result;
}

/**
 * Text that settles out of random characters the first time it scrolls into view:
 * `<span appDecode="01 — About"></span>`. Screen readers get the real text throughout.
 */
@Component({
  selector: '[appDecode]',
  template: `<span class="sr-only">{{ text() }}</span
    ><span aria-hidden="true">{{ scrambled() ?? text() }}</span>`,
})
export class Decode {
  readonly text = input.required<string>({ alias: 'appDecode' });
  /** Changes only the digits, for figures such as "3+". */
  readonly digitsOnly = input(false, { transform: booleanAttribute });

  /** The text as it looks right now, or `null` while it is not animating. */
  protected readonly scrambled = signal<string | null>(null);

  private frame = 0;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const observer = inject(RevealObserver);
    const motion = inject(Motion);

    afterNextRender(() =>
      observer.watch(element, () => {
        if (motion.on()) {
          this.play();
        }
      }),
    );
    inject(DestroyRef).onDestroy(() => {
      observer.unwatch(element);
      cancelAnimationFrame(this.frame);
    });
  }

  private play(): void {
    const text = this.text();
    const duration = BASE_MS + text.length * PER_CHAR_MS;
    let started = 0;
    let drawn = -REDRAW_MS;

    const step = (now: number): void => {
      started ||= now;
      const progress = Math.min(1, (now - started) / duration);
      if (progress === 1) {
        this.scrambled.set(null);
        this.frame = 0;
        return;
      }
      if (now - drawn >= REDRAW_MS) {
        drawn = now;
        this.scrambled.set(scramble(text, progress, this.digitsOnly()));
      }
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}
