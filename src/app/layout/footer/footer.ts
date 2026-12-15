import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { PROFILE } from '../../content/profile';
import { Motion } from '../../shared/motion';

@Component({
  selector: 'app-footer',
  template: `
    <footer #footer class="wrap foot">
      <span>© {{ year }} {{ profile.name }}</span>
      <span>{{ profile.location }} · GMT+8</span>
      <a href="#top"
        >Back to top <svg class="ic" aria-hidden="true"><use href="#i-up" /></svg
      ></a>

      <!-- Pinned to the corner of the screen, wherever the footer is. -->
      <button class="motion-btn" type="button" (click)="motion.toggle()">
        <svg class="ic" aria-hidden="true">
          <use [attr.href]="motion.on() ? '#i-pause' : '#i-play'" />
        </svg>
        <span>{{ motion.on() ? 'Pause motion' : 'Play motion' }}</span>
      </button>
    </footer>
  `,
  styleUrl: './footer.css',
})
export class Footer {
  protected readonly profile = PROFILE;
  protected readonly year = new Date().getFullYear();
  protected readonly motion = inject(Motion);

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly footer = viewChild.required<ElementRef<HTMLElement>>('footer');

  constructor() {
    afterNextRender(() => this.publishHeight());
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
