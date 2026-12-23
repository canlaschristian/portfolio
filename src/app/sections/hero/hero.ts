import { Component, output } from '@angular/core';
import { PROFILE } from '../../content/profile';
import { GiantWord } from '../../shared/giant-word';
import { ParkedJeepney } from './parked-jeepney';

/** The first screen: who I am, and a jeepney that waits to be ridden. */
@Component({
  selector: 'app-hero',
  imports: [GiantWord, ParkedJeepney],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  /** Somebody asks for the short version. */
  readonly shortVersion = output();

  protected readonly name = PROFILE.name;
}
