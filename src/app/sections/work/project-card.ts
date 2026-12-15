import { Component, input } from '@angular/core';
import { Project } from '../../content/projects';
import { Spotlight } from '../../shared/pointer';
import { ProjectVisual } from './project-visual';

/**
 * One project in the work grid: `<article appProjectCard [project]="project">`.
 * Once a project has a `url`, its title becomes a link that covers the whole card.
 */
@Component({
  selector: 'article[appProjectCard]',
  imports: [ProjectVisual],
  templateUrl: './project-card.html',
  styleUrl: './project-card.css',
  hostDirectives: [Spotlight],
  host: {
    '[class.big]': 'project().featured',
  },
})
export class ProjectCard {
  readonly project = input.required<Project>();
}
