import { Component } from '@angular/core';
import { PROJECTS } from '../../content/projects';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';
import { ProjectCard } from './project-card';

@Component({
  selector: 'app-work',
  imports: [ProjectCard, Reveal, Section],
  templateUrl: './work.html',
  styleUrl: './work.css',
})
export class Work {
  protected readonly projects = PROJECTS;
}
