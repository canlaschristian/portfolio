import { Component } from '@angular/core';
import { EXPERIENCE } from '../../content/experience';

/** My jobs so far, as stops on a road that the jeepney drives along. */
@Component({
  selector: 'app-experience',
  templateUrl: './experience.html',
  styleUrl: './experience.css',
})
export class Experience {
  protected readonly jobs = EXPERIENCE;
}
