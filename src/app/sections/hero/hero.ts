import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '../../content/profile';
import { FINE_POINTER, REDUCED_MOTION } from '../../shared/media';
import { DownloadLink } from '../../shared/download-link';
import { Section } from '../../shared/section-tracker';
import { CodeCard } from './code-card';
import { DotGrid } from './dot-grid';
import { RoleTyper } from './role-typer';

@Component({
  selector: 'app-hero',
  imports: [CodeCard, DotGrid, DownloadLink, NgOptimizedImage, RoleTyper, Section],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly profile = PROFILE;
  /** False while the hero is scrolled out of view, which pauses its animations. */
  protected readonly visible = signal(true);

  private readonly hero = viewChild.required<ElementRef<HTMLElement>>('hero');
  private readonly tilt = viewChild.required<ElementRef<HTMLElement>>('tilt');

  constructor() {
    const tiltWithPointer = inject(FINE_POINTER) && !inject(REDUCED_MOTION);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const hero = this.hero().nativeElement;

      const observer = new IntersectionObserver((entries) =>
        this.visible.set(entries[entries.length - 1].isIntersecting),
      );
      observer.observe(hero);
      destroyRef.onDestroy(() => observer.disconnect());

      if (tiltWithPointer) {
        this.leanCodeWindowTowardsPointer(hero);
      }
    });
  }

  private leanCodeWindowTowardsPointer(hero: HTMLElement): void {
    const card = this.tilt().nativeElement;

    hero.addEventListener('pointermove', (event) => {
      const box = hero.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.transform = `rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg)`;
    });
    hero.addEventListener('pointerleave', () => (card.style.transform = ''));
  }
}
