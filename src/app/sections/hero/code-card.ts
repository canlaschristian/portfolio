import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { Motion } from '../../shared/motion';
import { Segment, segmentsLength, sliceSegments } from '../../shared/typewriter';

/** One run of code in a syntax colour (see code-card.css), or plain when there is none. */
const run =
  (tone?: string) =>
  (text: string): Segment => ({ text, tone });
const plain = run();
const kw = run('kw');
const type = run('type');
const fn = run('fn');
const str = run('str');
const com = run('com');

/** The C# shown in the window: how a project is delivered, one step per paragraph. */
const SNIPPET: readonly Segment[] = [
  kw('var'),
  plain(' me = '),
  kw('new'),
  plain(' '),
  type('Developer'),
  plain('('),
  str('"Christian"'),
  plain(');\n\n'),

  com('// requirements, then UI/UX'),
  plain('\n'),
  kw('var'),
  plain(' spec = '),
  kw('await'),
  plain(' me.'),
  fn('Plan'),
  plain('(yourIdea);\n\n'),

  com('// ASP.NET Web API + SQL Server'),
  plain('\n'),
  kw('var'),
  plain(' api = '),
  kw('await'),
  plain(' me.'),
  fn('Build'),
  plain('<'),
  type('Api'),
  plain('>(spec);\n\n'),

  com('// Angular on web, Ionic on mobile'),
  plain('\n'),
  kw('var'),
  plain(' app = '),
  kw('await'),
  plain(' me.'),
  fn('Build'),
  plain('<'),
  type('App'),
  plain('>(api);\n\n'),

  com('// unit + integration tests'),
  plain('\n'),
  kw('await'),
  plain(' me.'),
  fn('Test'),
  plain('(api, app);\n'),
  kw('await'),
  plain(' me.'),
  fn('Ship'),
  plain('(app);'),
];
const TEXT = SNIPPET.map((segment) => segment.text).join('');
const LENGTH = segmentsLength(SNIPPET);

/** The steps listed under the code. Each is done once the line ending in `after` is typed. */
const STEPS = [
  { name: 'plan', after: 'Plan(yourIdea);' },
  { name: 'build', after: 'Build<App>(api);' },
  { name: 'test', after: 'Test(api, app);' },
  { name: 'ship', after: 'Ship(app);' },
].map(({ name, after }) => ({ name, at: TEXT.indexOf(after) + after.length }));

/** Typing waits for the hero's entrance animation to bring the window in. */
const START_DELAY_MS = 950;
const TICK_MS = 20;
const CHARS_PER_TICK = 2;
/** The pause at the end of every line. */
const LINE_PAUSE_MS = 90;
const BUILD_DELAY_MS = 350;

/**
 * The editor window in the hero: a C# snippet types itself, the four delivery steps
 * tick off as their lines appear, and then it "builds".
 *
 * It is prerendered finished, so the code is there without JavaScript. In a browser it
 * is cleared and typed out; `live` tells the stylesheet that this has taken over, which
 * keeps the finished code from flashing before the page starts running.
 */
@Component({
  selector: 'app-code-card',
  templateUrl: './code-card.html',
  styleUrl: './code-card.css',
  host: { '[class.live]': 'live()' },
})
export class CodeCard {
  private readonly count = signal(LENGTH);
  protected readonly typed = computed(() => sliceSegments(SNIPPET, this.count()));
  protected readonly steps = computed(() =>
    STEPS.map(({ name, at }) => ({ name, done: this.count() >= at })),
  );
  /** True once the snippet is complete and the "Build succeeded" line should show. */
  protected readonly built = signal(true);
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
      this.built.set(false);
      this.timer = setTimeout(this.type, START_DELAY_MS);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Adds the next characters of the current line, then schedules the following step. */
  private readonly type = (): void => {
    const from = this.count();
    const newline = TEXT.indexOf('\n', from);
    const lineEnd = newline < 0 ? LENGTH : newline + 1;
    const count = Math.min(lineEnd, from + CHARS_PER_TICK);
    this.count.set(count);

    if (count === LENGTH) {
      this.timer = setTimeout(() => this.built.set(true), BUILD_DELAY_MS);
    } else {
      this.timer = setTimeout(this.type, count === lineEnd ? LINE_PAUSE_MS : TICK_MS);
    }
  };
}
