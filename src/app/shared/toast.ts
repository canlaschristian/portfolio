import { Service, signal } from '@angular/core';

const VISIBLE_MS = 1800;
/** Matches the slide-out transition of `.toast` in app.css. */
const SLIDE_OUT_MS = 500;

/** The single "Copied to clipboard" style message at the bottom of the page. */
@Service()
export class Toast {
  readonly text = signal('');
  readonly visible = signal(false);

  private timer?: ReturnType<typeof setTimeout>;

  show(message: string): void {
    clearTimeout(this.timer);
    this.text.set(message);
    this.visible.set(true);
    this.timer = setTimeout(() => {
      this.visible.set(false);
      // Empty the live region once it is off screen, so the same message is announced next time.
      this.timer = setTimeout(() => this.text.set(''), SLIDE_OUT_MS);
    }, VISIBLE_MS);
  }
}
