import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '../../content/profile';
import { DownloadLink } from '../../shared/download-link';
import { FINE_POINTER } from '../../shared/media';
import { Motion } from '../../shared/motion';
import { Magnet } from '../../shared/pointer';
import { Section } from '../../shared/section-tracker';
import { CodeCard } from './code-card';
import { DotGrid } from './dot-grid';
import { RoleTyper } from './role-typer';
import { ScrollHint } from './scroll-hint';

/** How far the code window leans when the pointer is at the edge of the screen, in degrees. */
const LEAN_SIDEWAYS = 7;
const LEAN_UPWARDS = 6;

const clamp = (value: number) => Math.min(1, Math.max(-1, value));
const hundredths = (value: number) => Number(value.toFixed(2));

@Component({
  selector: 'app-hero',
  imports: [
    CodeCard,
    DotGrid,
    DownloadLink,
    Magnet,
    NgOptimizedImage,
    RoleTyper,
    ScrollHint,
    Section,
  ],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly profile = PROFILE;

  private readonly motion = inject(Motion);
  /** False while the hero is scrolled out of view. */
  private readonly visible = signal(true);
  /** The dot grid rests while nobody can see it and while the visitor has paused motion. */
  protected readonly gridRunning = computed(() => this.visible() && this.motion.on());

  private readonly hero = viewChild.required<ElementRef<HTMLElement>>('hero');
  private readonly tilt = viewChild.required<ElementRef<HTMLElement>>('tilt');

  constructor() {
    const finePointer = inject(FINE_POINTER);
    const view = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const hero = this.hero().nativeElement;

      const observer = new IntersectionObserver((entries) =>
        this.visible.set(entries[entries.length - 1].isIntersecting),
      );
      observer.observe(hero);
      destroyRef.onDestroy(() => observer.disconnect());

      if (finePointer) {
        this.leanCodeWindowTowardsPointer(hero, view!);
      }
    });
  }

  private leanCodeWindowTowardsPointer(hero: HTMLElement, view: Window): void {
    const card = this.tilt().nativeElement;

    hero.addEventListener('pointermove', (event) => {
      if (!this.motion.on()) {
        return;
      }
      // -1 to 1: how far the pointer is from the window's centre, in half screens.
      const box = card.getBoundingClientRect();
      const x = clamp((event.clientX - (box.left + box.width / 2)) / (view.innerWidth / 2));
      const y = clamp((event.clientY - (box.top + box.height / 2)) / (view.innerHeight / 2));
      card.style.transform = `rotateY(${hundredths(x * LEAN_SIDEWAYS)}deg) rotateX(${hundredths(-y * LEAN_UPWARDS)}deg)`;
    });
    hero.addEventListener('pointerleave', () => (card.style.transform = ''));
  }
}
