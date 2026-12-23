import { Component } from '@angular/core';
import { PROJECTS } from '../../content/projects';
import { GiantWord } from '../../shared/giant-word';

/** Three projects, on show in the windows of the jeepney. */
@Component({
  selector: 'app-projects',
  imports: [GiantWord],
  templateUrl: './projects.html',
  styleUrl: './projects.css',
})
export class Projects {
  protected readonly projects = PROJECTS;
}
