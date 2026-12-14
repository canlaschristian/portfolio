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
import { PROFILE } from '../../content/profile';

const MANILA_TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  hour: 'numeric',
  minute: '2-digit',
});

@Component({
  selector: 'app-footer',
  template: `
    <footer #footer class="wrap foot">
      <span>© {{ year }} {{ profile.name }}</span>
      <span
        >{{ profile.location }} · <span class="clock">{{ time() }}</span> GMT+8</span
      >
      <a href="#top">Back to top ↑</a>
    </footer>
  `,
  styleUrl: './footer.css',
})
export class Footer {
  protected readonly profile = PROFILE;
  protected readonly year = new Date().getFullYear();
  /** Local time in Manila; a placeholder until the page runs in a browser. */
  protected readonly time = signal('--:--');

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly footer = viewChild.required<ElementRef<HTMLElement>>('footer');

  constructor() {
    afterNextRender(() => {
      this.startClock();
      this.publishHeight();
    });
  }

  private startClock(): void {
    const tick = () => this.time.set(MANILA_TIME.format(new Date()));
    tick();
    const timer = setInterval(tick, 15_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  /**
   * Publishes the footer height as `--foot-h`, which the contact section subtracts
   * from its own height so the two fill exactly one screen when sections snap.
   */
  private publishHeight(): void {
    const view = this.document.defaultView!;
    const publish = () =>
      this.document.documentElement.style.setProperty(
        '--foot-h',
        `${this.footer().nativeElement.offsetHeight}px`,
      );

    publish();
    view.addEventListener('resize', publish);
    this.document.fonts?.ready.then(publish);
    this.destroyRef.onDestroy(() => view.removeEventListener('resize', publish));
  }
}
