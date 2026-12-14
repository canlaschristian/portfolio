import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { EXPERIENCE } from '../../content/experience';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';

/** Below this width the tabs sit in a row above the panel instead of a column beside it. */
const TABS_IN_A_ROW = '(max-width: 980px)';

/** Work history as tabs: one per employer, with that employer's roles in the panel. */
@Component({
  selector: 'app-experience',
  imports: [Reveal, Section],
  templateUrl: './experience.html',
  styleUrl: './experience.css',
})
export class Experience {
  protected readonly employers = EXPERIENCE;
  /** Index of the employer whose panel is showing. */
  protected readonly selected = signal(0);

  private readonly document = inject(DOCUMENT);
  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');
  private readonly indicator = viewChild.required<ElementRef<HTMLElement>>('indicator');

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Runs after every render in which the selected tab changed.
    afterRenderEffect(() => this.placeIndicator());

    // The tabs also move and change size without the selection changing.
    afterNextRender(() => {
      const view = this.document.defaultView!;
      const place = () => this.placeIndicator();
      view.addEventListener('resize', place);
      destroyRef.onDestroy(() => view.removeEventListener('resize', place));
      this.document.fonts?.ready.then(place);
    });
  }

  /** Arrow keys move between tabs, wrapping round at both ends. */
  protected onKeydown(event: KeyboardEvent, index: number): void {
    const count = this.employers.length;
    let next: number;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      next = (index + 1) % count;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      next = (index - 1 + count) % count;
    } else {
      return;
    }

    event.preventDefault();
    this.selected.set(next);
    this.tabs()[next].nativeElement.focus();
  }

  /** Slides the lime line to the selected tab: beside it in a column, under it in a row. */
  private placeIndicator(): void {
    const tab = this.tabs()[this.selected()].nativeElement;
    const line = this.indicator().nativeElement.style;

    if (this.document.defaultView!.matchMedia(TABS_IN_A_ROW).matches) {
      line.height = '2px';
      line.width = `${tab.offsetWidth}px`;
      line.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop + tab.offsetHeight - 2}px)`;
    } else {
      line.width = '2px';
      line.height = `${tab.offsetHeight}px`;
      line.transform = `translateY(${tab.offsetTop}px)`;
    }
  }
}
