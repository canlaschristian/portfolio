import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { EXPERIENCE } from '../../content/experience';
import { Decode } from '../../shared/decode';
import { Motion } from '../../shared/motion';
import { Spotlight } from '../../shared/pointer';
import { Reveal } from '../../shared/reveal';
import { ScrollFrames } from '../../shared/scroll-frames';
import { Section } from '../../shared/section-tracker';

/** How far down the screen the reading line normally sits. */
const READING_LINE = 0.62;

/**
 * Where the reading line is, in pixels from the top of the screen. The timeline is
 * filled, and its entries lit, down to this line.
 *
 * It sits 62% of the way down. Near the end of the section it moves on to the bottom of
 * the screen, so that the last entry is reached where the page snaps section by section
 * and the timeline can scroll no further.
 */
export function readingLine(viewportHeight: number, sectionBottom: number): number {
  const leftToScroll = Math.max(0, sectionBottom - viewportHeight);
  const belowTheLine = viewportHeight * (1 - READING_LINE);
  return viewportHeight * READING_LINE + Math.max(0, belowTheLine - leftToScroll);
}

/** The share (0 to 1) of the timeline's line that lies above the reading line. */
export function filledShare(line: number, railTop: number, railHeight: number): number {
  return railHeight > 0 ? Math.min(1, Math.max(0, (line - railTop) / railHeight)) : 0;
}

/** The work history as a timeline that fills in as it is scrolled through. */
@Component({
  selector: 'app-experience',
  imports: [Decode, Reveal, Section, Spotlight],
  templateUrl: './experience.html',
  styleUrl: './experience.css',
})
export class Experience {
  protected readonly roles = EXPERIENCE;
  /**
   * How many entries the line has reached, counting "Next" at the top. All of them where
   * nothing follows the scroll position: in the prerendered page and for visitors who
   * prefer reduced motion.
   */
  protected readonly reached = signal(EXPERIENCE.length + 1);

  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  private readonly rail = viewChild.required<ElementRef<HTMLElement>>('rail');
  private readonly dots = viewChildren<ElementRef<HTMLElement>>('dot');

  constructor() {
    const motion = inject(Motion);
    const frames = inject(ScrollFrames);
    const view = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (motion.reduced) {
        return;
      }
      const stop = frames.watch(() => this.fillTo(view!.innerHeight));
      destroyRef.onDestroy(stop);
    });
  }

  /** Fills the line, and lights the entries, down to the reading line. */
  private fillTo(viewportHeight: number): void {
    const line = readingLine(
      viewportHeight,
      this.section().nativeElement.getBoundingClientRect().bottom,
    );
    const rail = this.rail().nativeElement;
    const box = rail.getBoundingClientRect();
    // Written straight to the element: it changes on every scroll frame.
    rail.style.setProperty('--tl', filledShare(line, box.top, box.height).toFixed(4));

    const centre = (dot: ElementRef<HTMLElement>) => {
      const { top, height } = dot.nativeElement.getBoundingClientRect();
      return top + height / 2;
    };
    this.reached.set(this.dots().filter((dot) => centre(dot) <= line).length);
  }
}
