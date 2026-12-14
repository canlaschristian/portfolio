import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { REDUCED_MOTION } from '../../shared/media';
import { Segment, segmentsLength, sliceSegments } from '../../shared/typewriter';

/** The specialties the line cycles through; each is followed by " developer". */
const ROLES: readonly (readonly Segment[])[] = ['Full-stack', '.NET', 'Angular', 'React'].map(
  (specialty) => [{ text: specialty, tone: 'lime' }, { text: ' developer' }],
);

const START_DELAY_MS = 700;
/** Typing speed per character: this much plus up to TYPE_JITTER_MS, so it feels hand-typed. */
const TYPE_MS = 55;
const TYPE_JITTER_MS = 60;
const DELETE_MS = 30;
/** How long a finished role stays before it is deleted. */
const HOLD_MS = 1900;
/** Pause on the empty line before the next role. */
const BETWEEN_MS = 380;
/** How often to look again while the hero is off screen. */
const RECHECK_MS = 400;

/**
 * The hero's role line. Types "Full-stack developer", deletes it, then does the same
 * for .NET, Angular and React, in a loop.
 *
 * Visitors who prefer reduced motion (or have no JavaScript) get the fixed line
 * "Full-stack .NET developer" instead; the stylesheet makes that switch.
 */
@Component({
  selector: '[appRoleTyper]',
  template: `
    <span class="sr-only">Full-stack developer: .NET, Angular and React</span>
    <span class="role-static" aria-hidden="true"
      >Full-stack <span class="lime">.NET</span> developer</span
    >
    <span class="role-typed" aria-hidden="true">
      @for (segment of typed(); track $index) {
        <span [class]="segment.tone">{{ segment.text }}</span>
      }
    </span>
    <span class="role-caret" [class.typing]="typing()" aria-hidden="true"></span>
  `,
  styleUrl: './role-typer.css',
})
export class RoleTyper {
  /** Set to false to pause, e.g. while the hero is scrolled out of view. */
  readonly active = input(true);

  private readonly role = signal(0);
  private readonly count = signal(0);
  protected readonly typed = computed(() => sliceSegments(ROLES[this.role()], this.count()));
  /** True while characters are appearing or disappearing; the caret only blinks in between. */
  protected readonly typing = signal(false);

  private direction: 1 | -1 = 1;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const reducedMotion = inject(REDUCED_MOTION);

    afterNextRender(() => {
      if (!reducedMotion) {
        this.timer = setTimeout(this.step, START_DELAY_MS);
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Adds or removes one character, then schedules the next step. */
  private readonly step = (): void => {
    if (!this.active()) {
      this.timer = setTimeout(this.step, RECHECK_MS);
      return;
    }

    const count = this.count() + this.direction;
    this.count.set(count);
    this.typing.set(true);
    let wait = this.direction > 0 ? TYPE_MS + Math.random() * TYPE_JITTER_MS : DELETE_MS;

    if (this.direction > 0 && count >= segmentsLength(ROLES[this.role()])) {
      // Fully typed: hold, then start deleting.
      this.direction = -1;
      this.typing.set(false);
      wait = HOLD_MS;
    } else if (this.direction < 0 && count <= 0) {
      // Fully deleted: move on to the next role.
      this.direction = 1;
      this.role.update((role) => (role + 1) % ROLES.length);
      this.typing.set(false);
      wait = BETWEEN_MS;
    }

    this.timer = setTimeout(this.step, wait);
  };
}
