import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { STORY, TRAITS } from '../../content/about';
import { PROFILE } from '../../content/profile';
import { Decode } from '../../shared/decode';
import { LocalTime } from '../../shared/local-time';
import { Motion } from '../../shared/motion';
import { Spotlight } from '../../shared/pointer';
import { Reveal } from '../../shared/reveal';
import { ScrollFrames } from '../../shared/scroll-frames';
import { Section } from '../../shared/section-tracker';

/** The first word lights up when the paragraph's top edge is this far down the screen. */
const LIGHT_FROM = 0.86;
/** The last one is lit when it has come up to here, */
const LIGHT_UNTIL = 0.35;
/** or to just short of where the paragraph comes to rest, if that is lower on the screen. */
const BEFORE_REST = 0.04;

/**
 * How many of a paragraph's words are lit, given how far it has travelled up the screen.
 *
 * `top` is where its top edge is on the screen right now. `restTop` is where that edge sits
 * once its section has snapped to the top of the screen: the paragraph cannot travel any
 * higher there, so every word must be lit by then.
 */
export function litWords(
  top: number,
  viewportHeight: number,
  restTop: number,
  wordCount: number,
): number {
  const from = viewportHeight * LIGHT_FROM;
  const until = Math.min(
    from - 1,
    Math.max(viewportHeight * LIGHT_UNTIL, restTop + viewportHeight * BEFORE_REST),
  );
  const travelled = Math.min(1, Math.max(0, (from - top) / (from - until)));
  return Math.round(travelled * wordCount);
}

@Component({
  selector: 'app-about',
  imports: [Decode, LocalTime, Reveal, Section, Spotlight],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About {
  protected readonly profile = PROFILE;
  protected readonly traits = TRAITS;
  protected readonly words = STORY.split(' ');
  /**
   * How many words of the paragraph are lit. All of them where nothing follows the scroll
   * position: in the prerendered page and for visitors who prefer reduced motion.
   */
  protected readonly lit = signal(this.words.length);

  private readonly statement = viewChild.required<ElementRef<HTMLElement>>('statement');

  constructor() {
    const motion = inject(Motion);
    const frames = inject(ScrollFrames);
    const view = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (motion.reduced) {
        return;
      }
      const paragraph = this.statement().nativeElement;
      const stop = frames.watch(() =>
        this.lit.set(
          litWords(
            paragraph.getBoundingClientRect().top,
            view!.innerHeight,
            // Its distance from the top of the section, which is its positioned ancestor.
            paragraph.offsetTop,
            this.words.length,
          ),
        ),
      );
      destroyRef.onDestroy(stop);
    });
  }
}
