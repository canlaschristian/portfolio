import { DOCUMENT, Service, computed, inject, signal } from '@angular/core';
import { REDUCED_MOTION } from './media';

/**
 * Whether the page's ambient animation is running. The visitor can pause it with the
 * button in the corner (see Footer), which stops everything that would otherwise never
 * end: the orbit, the floating logos, the drifting glows and the effects that follow
 * the pointer.
 */
@Service()
export class Motion {
  /** True when the visitor's system asks for less motion; the page then keeps still by itself. */
  readonly reduced = inject(REDUCED_MOTION);

  private readonly paused = signal(false);
  private readonly page = inject(DOCUMENT).documentElement;

  /** False while paused or reduced. */
  readonly on = computed(() => !this.reduced && !this.paused());

  /** Pauses the motion, or plays it again. */
  toggle(): void {
    this.paused.update((paused) => !paused);
    // The stylesheet holds its endless animations under this class.
    this.page.classList.toggle('motion-off', this.paused());
  }
}
