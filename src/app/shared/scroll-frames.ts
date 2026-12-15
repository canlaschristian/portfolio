import { DOCUMENT, DestroyRef, Service, inject } from '@angular/core';

/**
 * Runs the effects that follow the scroll position (the paragraph that lights up, the
 * timeline that fills) at most once per painted frame, from a single pair of listeners.
 */
@Service()
export class ScrollFrames {
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly watchers = new Set<() => void>();
  /** Id of the queued animation frame, or 0 while nothing is queued. */
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopListening());
  }

  /**
   * Calls `watcher` now, then on every frame in which the page scrolled or was resized.
   * Returns a function that stops it. Call this in the browser only.
   */
  watch(watcher: () => void): () => void {
    if (!this.watchers.size) {
      this.view?.addEventListener('scroll', this.queue, { passive: true });
      this.view?.addEventListener('resize', this.queue);
    }
    this.watchers.add(watcher);
    watcher();

    return () => {
      this.watchers.delete(watcher);
      if (!this.watchers.size) {
        this.stopListening();
      }
    };
  }

  private readonly queue = (): void => {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      for (const watcher of this.watchers) {
        watcher();
      }
    });
  };

  private stopListening(): void {
    this.view?.removeEventListener('scroll', this.queue);
    this.view?.removeEventListener('resize', this.queue);
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }
}
