import { Component, ElementRef, afterNextRender, inject, input, viewChild } from '@angular/core';
import { Project } from '../../content/projects';
import { FINE_POINTER, REDUCED_MOTION } from '../../shared/media';
import { ProjectVisual } from './project-visual';

/**
 * One project in the work grid: `<a appProjectCard [project]="project">`.
 * A project without a `url` keeps its card but the link goes nowhere yet.
 */
@Component({
  selector: 'a[appProjectCard]',
  imports: [ProjectVisual],
  templateUrl: './project-card.html',
  styleUrl: './project-card.css',
  host: {
    '[class.big]': 'project().featured',
    '[attr.href]': 'project().url ?? "#"',
    '[attr.target]': 'project().url ? "_blank" : null',
    '[attr.rel]': 'project().url ? "noopener" : null',
    '(click)': 'onClick($event)',
  },
})
export class ProjectCard {
  readonly project = input.required<Project>();

  private readonly inner = viewChild.required<ElementRef<HTMLElement>>('inner');

  constructor() {
    const card = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tiltWithPointer = inject(FINE_POINTER) && !inject(REDUCED_MOTION);

    afterNextRender(() => {
      if (tiltWithPointer) {
        this.leanTowardsPointer(card);
      }
    });
  }

  protected onClick(event: Event): void {
    if (!this.project().url) {
      event.preventDefault();
    }
  }

  /** Tilts the card towards the cursor and moves a soft highlight under it. */
  private leanTowardsPointer(card: HTMLElement): void {
    // The pointer is tracked on the link while its child tilts, so the hit area stays still.
    const inner = this.inner().nativeElement.style;

    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      inner.transform = `perspective(1000px) rotateY(${((x - 0.5) * 6).toFixed(2)}deg) rotateX(${((0.5 - y) * 6).toFixed(2)}deg)`;
      inner.setProperty('--sx', `${(x * 100).toFixed(1)}%`);
      inner.setProperty('--sy', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => (inner.transform = ''));
  }
}
