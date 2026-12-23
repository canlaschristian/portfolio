import { Component, inject, output } from '@angular/core';
import { PROFILE } from '../../content/profile';
import { Journey } from '../../shared/journey';
import { SectionId } from '../../shared/places';
import { Cord } from './cord';

/** The bar at the top. It takes the colours of the section under it. */
@Component({
  selector: 'app-menu',
  imports: [Cord],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu {
  /** Somebody asks for the short version. */
  readonly shortVersion = output();

  protected readonly section = inject(Journey).section;
  protected readonly name = PROFILE.name;
  protected readonly links: readonly { id: SectionId; label: string }[] = [
    { id: 'work', label: 'What I do' },
    { id: 'tools', label: 'Tools' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
  ];
}
