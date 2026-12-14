import { Component, input } from '@angular/core';
import { Project } from '../../content/projects';

/**
 * The small UI illustration at the top of a project card, drawn entirely in CSS:
 * a dashboard, a booking calendar or a phone app. Purely decorative.
 */
@Component({
  selector: 'app-project-visual',
  templateUrl: './project-visual.html',
  styleUrl: './project-visual.css',
  host: {
    class: 'vis',
    '[class]': '"vis-" + kind()',
    'aria-hidden': 'true',
  },
})
export class ProjectVisual {
  readonly kind = input.required<Project['visual']>();

  /** Dashboard: width of each KPI bar and height of each chart column, in percent. */
  protected readonly kpiWidths = [72, 54, 86];
  protected readonly columnHeights = [42, 58, 36, 70, 52, 82, 64, 90, 56, 74, 68, 96];

  /** Calendar: four weeks of days. `on`/`alt` are bookings, `mut` belongs to another month. */
  protected readonly calendarDays = [
    ['mut', 'mut', '', '', 'on', '', ''],
    ['', 'alt', '', '', '', 'on', ''],
    ['', '', '', 'alt', '', '', ''],
    ['on', '', '', '', 'mut', 'mut', 'mut'],
  ].flat();
}
