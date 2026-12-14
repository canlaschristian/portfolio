import {
  DestroyRef,
  Directive,
  ElementRef,
  Service,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';

/** One shared observer that tells elements when they first scroll into view. */
@Service()
export class RevealObserver {
  private readonly callbacks = new Map<Element, () => void>();
  private observer?: IntersectionObserver;

  /** Calls `onVisible` once, the first time `element` scrolls into view. */
  watch(element: Element, onVisible: () => void): void {
    this.observer ??= new IntersectionObserver((entries) => this.handle(entries), {
      threshold: 0.12,
      rootMargin: '0px 0px -6% 0px',
    });
    this.callbacks.set(element, onVisible);
    this.observer.observe(element);
  }

  unwatch(element: Element): void {
    this.callbacks.delete(element);
    this.observer?.unobserve(element);
  }

  private handle(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue;
      }
      this.callbacks.get(entry.target)?.();
      this.unwatch(entry.target);
    }
  }
}

/**
 * Fades an element in the first time it scrolls into view.
 * Pass a number to delay the animation, e.g. `[appReveal]="120"` for 120 ms.
 */
@Directive({
  selector: '[appReveal]',
  host: {
    class: 'rv',
    '[class.in]': 'shown()',
    '[style.--d]': 'delay() ? delay() + "ms" : null',
  },
})
export class Reveal {
  /** Milliseconds to wait before animating, used to stagger neighbours. */
  readonly delay = input(0, {
    alias: 'appReveal',
    // A bare `appReveal` attribute arrives as an empty string.
    transform: (value: number | '') => value || 0,
  });

  protected readonly shown = signal(false);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const observer = inject(RevealObserver);

    afterNextRender(() => observer.watch(element, () => this.shown.set(true)));
    inject(DestroyRef).onDestroy(() => observer.unwatch(element));
  }
}
