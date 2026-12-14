import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { REDUCED_MOTION } from '../../shared/media';
import { Segment, segmentsLength, sliceSegments } from '../../shared/typewriter';

/** The C# shown in the window. `tone` picks the syntax colour (see code-card.css). */
const SNIPPET: readonly Segment[] = [
  { text: 'var', tone: 'kw' },
  { text: ' me = ' },
  { text: 'new', tone: 'kw' },
  { text: ' ' },
  { text: 'Developer', tone: 'type' },
  { text: '\n{\n    ' },
  { text: 'Name', tone: 'prop' },
  { text: ' = ' },
  { text: '"Christian Canlas"', tone: 'str' },
  { text: ',\n    ' },
  { text: 'Role', tone: 'prop' },
  { text: ' = ' },
  { text: '"Full-stack Developer"', tone: 'str' },
  { text: ',\n    ' },
  { text: 'Stack', tone: 'prop' },
  { text: ' = [' },
  { text: '".NET"', tone: 'str' },
  { text: ', ' },
  { text: '"Angular"', tone: 'str' },
  { text: ', ' },
  { text: '"React"', tone: 'str' },
  { text: '],\n    ' },
  { text: 'Experience', tone: 'prop' },
  { text: ' = ' },
  { text: '"3+ years"', tone: 'str' },
  { text: ',\n    ' },
  { text: 'OpenToWork', tone: 'prop' },
  { text: ' = ' },
  { text: 'true', tone: 'kw' },
  { text: '\n};\n\n' },
  { text: 'await', tone: 'kw' },
  { text: ' me.' },
  { text: 'BuildAsync', tone: 'fn' },
  { text: '(yourIdea);' },
];
const LENGTH = segmentsLength(SNIPPET);

/** Typing waits for the hero's entrance animation to finish. */
const START_DELAY_MS = 2400;
const TICK_MS = 24;
const CHARS_PER_TICK = 2;
const BUILD_DELAY_MS = 350;

/** The editor window in the hero: a C# snippet types itself, then "builds". */
@Component({
  selector: 'app-code-card',
  templateUrl: './code-card.html',
  styleUrl: './code-card.css',
})
export class CodeCard {
  private readonly count = signal(0);
  protected readonly typed = computed(() => sliceSegments(SNIPPET, this.count()));
  /** True once the snippet is complete and the "Build succeeded" line should show. */
  protected readonly built = signal(false);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const reducedMotion = inject(REDUCED_MOTION);

    afterNextRender(() => {
      if (reducedMotion) {
        this.count.set(LENGTH);
        this.built.set(true);
      } else {
        this.timer = setTimeout(this.type, START_DELAY_MS);
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  private readonly type = (): void => {
    this.count.update((count) => Math.min(LENGTH, count + CHARS_PER_TICK));
    this.timer =
      this.count() < LENGTH
        ? setTimeout(this.type, TICK_MS)
        : setTimeout(() => this.built.set(true), BUILD_DELAY_MS);
  };
}
