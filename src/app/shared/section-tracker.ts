import {
  DestroyRef,
  Directive,
  ElementRef,
  Service,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';

/** Knows the page sections and which one the visitor is currently reading. */
@Service()
export class SectionTracker {
  /** Id of the section crossing the middle of the screen, or `null` before any has. */
  readonly active = signal<string | null>(null);

  private readonly sections = new Map<string, HTMLElement>();
  private observer?: IntersectionObserver;

  element(id: string): HTMLElement | undefined {
    return this.sections.get(id);
  }

  register(section: HTMLElement): void {
    // The observed area is a thin band just above the middle of the screen;
    // whichever section crosses it is the one being read.
    this.observer ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.active.set(entry.target.id);
          }
        }
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    this.sections.set(section.id, section);
    this.observer.observe(section);
  }

  unregister(section: HTMLElement): void {
    this.sections.delete(section.id);
    this.observer?.unobserve(section);
  }
}

/** Marks a page section so the navigation can follow it: `<section id="work" appSection>`. */
@Directive({
  selector: '[appSection]',
})
export class Section {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tracker = inject(SectionTracker);

    afterNextRender(() => tracker.register(element));
    inject(DestroyRef).onDestroy(() => tracker.unregister(element));
  }
}
