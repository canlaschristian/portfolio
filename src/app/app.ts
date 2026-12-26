import { Component, ViewEncapsulation, afterNextRender, inject } from '@angular/core';
import { LoadingScreen } from './layout/loading-screen/loading-screen';
import { Menu } from './layout/menu/menu';
import { ShortVersion } from './layout/short-version/short-version';
import { Ride } from './ride/ride';
import { Contact } from './sections/contact/contact';
import { Experience } from './sections/experience/experience';
import { Hero } from './sections/hero/hero';
import { Projects } from './sections/projects/projects';
import { Services } from './sections/services/services';
import { Tools } from './sections/tools/tools';
import { Journey } from './shared/journey';

/**
 * The page. It is complete without the ride: that one is loaded afterwards, draws the jeepney
 * between the ground of the sections and their text, and lets them follow each other more slowly.
 */
@Component({
  selector: 'app-root',
  imports: [
    Contact,
    Experience,
    Hero,
    LoadingScreen,
    Menu,
    Projects,
    Ride,
    Services,
    ShortVersion,
    Tools,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  encapsulation: ViewEncapsulation.None, // They are about the page around it as well.
})
export class App {
  protected readonly journey = inject(Journey);

  constructor() {
    afterNextRender(() => this.journey.start());
  }
}
