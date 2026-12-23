import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Journey, opensElsewhere } from '../../shared/journey';
import { Sounds } from '../../shared/sounds';

/** How far the rope has to be pulled, in pixels, and how far it gives. */
const PULLED = 12;
const LONGEST = 70;

/**
 * The cord that stops a jeepney. It hangs on the link to Contact, and is that link: a click, a tap,
 * Enter and a pull on the rope all do the same.
 */
@Component({
  selector: 'a[appCord]',
  template: `
    <ng-content />
    <i
      #rope
      class="rope"
      aria-hidden="true"
      [style.--pull.px]="stretch()"
      (pointerdown)="grab($event)"
      (pointermove)="pull($event)"
      (pointerup)="letGo($event)"
      (pointercancel)="letGo($event)"
    ></i>
  `,
  styleUrl: './cord.css',
  host: {
    '[class.held]': 'grabbedAt() !== null',
    '[class.rung]': 'isRung()',
    '(click)': 'ring($event)',
    '(dragstart)': '$event.preventDefault()',
  },
})
export class Cord {
  private readonly link = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
  private readonly rope = viewChild.required<ElementRef<HTMLElement>>('rope');
  private readonly journey = inject(Journey);
  private readonly sounds = inject(Sounds);

  /** Where the pointer took hold of the rope, or `null` while nobody holds it. */
  protected readonly grabbedAt = signal<number | null>(null);
  protected readonly stretch = signal<number | null>(null);
  protected readonly isRung = signal(false);

  private wasPulled = false;
  private rangAt = -Infinity;

  protected grab(event: PointerEvent): void {
    this.rope().nativeElement.setPointerCapture(event.pointerId);
    this.grabbedAt.set(event.clientY);
  }

  protected pull(event: PointerEvent): void {
    const from = this.grabbedAt();
    if (from !== null) {
      this.stretch.set(Math.max(0, Math.min(LONGEST, (event.clientY - from) * 0.8)));
    }
  }

  protected letGo(event: PointerEvent): void {
    const from = this.grabbedAt();
    if (from === null) {
      return;
    }
    this.grabbedAt.set(null);
    this.stretch.set(null);
    if (event.type === 'pointerup' && event.clientY - from > PULLED) {
      // Some browsers make a click of this by themselves. The others get one here.
      setTimeout(() => {
        if (performance.now() - this.rangAt > 200) {
          this.wasPulled = true;
          this.link.click();
        }
      }, 30);
    }
  }

  /** The link is followed by `Journey`; this is the rest of it. */
  protected ring(event: MouseEvent): void {
    if (opensElsewhere(event)) {
      return;
    }
    this.rangAt = performance.now();
    // Somebody who only follows the link gets no sound, unless they have already asked for one.
    if (event.target === this.rope().nativeElement || this.wasPulled || this.sounds.heard) {
      this.sounds.bell();
    }
    this.wasPulled = false;
    this.isRung.set(true);
    setTimeout(() => this.isRung.set(false), 130);
    this.journey.stopHere();
  }
}
