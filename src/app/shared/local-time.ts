import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';

const MANILA_TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  hour: 'numeric',
  minute: '2-digit',
});
const REFRESH_MS = 15_000;

/** The time in Manila right now, e.g. "8:05 AM"; a placeholder until the page runs in a browser. */
@Component({
  selector: 'app-local-time',
  template: `{{ time() }}`,
})
export class LocalTime {
  protected readonly time = signal('--:--');

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const tick = () => this.time.set(MANILA_TIME.format(new Date()));
      tick();
      const timer = setInterval(tick, REFRESH_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }
}
