import { Component } from '@angular/core';
import { SERVICES } from '../../content/services';
import { GiantWord } from '../../shared/giant-word';

/** What I do, told by a fare that is passed to the driver while the change comes back. */
@Component({
  selector: 'app-services',
  imports: [GiantWord],
  templateUrl: './services.html',
  styleUrl: './services.css',
})
export class Services {
  protected readonly services = SERVICES;
}
