import { Component } from '@angular/core';
import { SERVICES } from '../../content/services';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';

@Component({
  selector: 'app-services',
  imports: [Reveal, Section],
  templateUrl: './services.html',
  styleUrl: './services.css',
})
export class Services {
  /** The services with their card number: "01", "02", … */
  protected readonly services = SERVICES.map((service, index) => ({
    ...service,
    number: String(index + 1).padStart(2, '0'),
  }));
}
