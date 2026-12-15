import { Component } from '@angular/core';

/**
 * The small mouse with a moving wheel at the bottom of the hero, a link to what follows:
 * `<a appScrollHint href="#about" aria-label="Scroll to About"></a>`.
 * It only shows where there is a mouse and the window is tall enough for it.
 */
@Component({
  selector: 'a[appScrollHint]',
  template: `<span></span>`,
  styleUrl: './scroll-hint.css',
  // The "pause motion" rule in styles.css finds the wheel by this class.
  host: { class: 'scroll-hint' },
})
export class ScrollHint {}
