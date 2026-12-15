import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { Motion } from '../../shared/motion';
import { Segment, segmentsLength, sliceSegments } from '../../shared/typewriter';

const ROLE: readonly Segment[] = [
  { text: 'Full-stack ' },
  { text: '.NET', tone: 'accent' },
  { text: ' developer' },
];
const LENGTH = segmentsLength(ROLE);

/** Typing waits for the hero's entrance animation to reach this line. */
const START_DELAY_MS = 760;
const TYPE_MS = 46;

/**
 * The hero's role line, "Full-stack .NET developer". It is typed once and then stays.
 *
 * The line is prerendered complete, so it is there without JavaScript. In a browser it
 * is cleared and typed out; `live` tells the stylesheet that this has taken over, which
 * keeps the complete line from flashing before the page starts running.
 */
@Component({
  selector: '[appRoleTyper]',
  template: `
    <span class="sr-only">Full-stack .NET developer</span>
    <span class="role-typed" aria-hidden="true">
      @for (segment of typed(); track $index) {
        <span [class]="segment.tone">{{ segment.text }}</span>
      }
    </span>
    <span class="role-caret" [class.done]="done()" aria-hidden="true"></span>
  `,
  styleUrl: './role-typer.css',
  host: { '[class.live]': 'live()' },
})
export class RoleTyper {
  private readonly count = signal(LENGTH);
  protected readonly typed = computed(() => sliceSegments(ROLE, this.count()));
  /** True once the last character is in; the caret then blinks out. */
  protected readonly done = signal(false);
  protected readonly live = signal(false);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const motion = inject(Motion);

    afterNextRender(() => {
      this.live.set(true);
      if (motion.reduced) {
        return;
      }
      this.count.set(0);
      this.timer = setTimeout(this.type, START_DELAY_MS);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Adds one character, then schedules the next. */
  private readonly type = (): void => {
    this.count.update((count) => count + 1);
    if (this.count() < LENGTH) {
      this.timer = setTimeout(this.type, TYPE_MS);
    } else {
      this.done.set(true);
    }
  };
}
