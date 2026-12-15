import { Component } from '@angular/core';
import { SERVICES } from '../../content/services';
import { Decode } from '../../shared/decode';
import { Spotlight } from '../../shared/pointer';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';

@Component({
  selector: 'app-services',
  imports: [Decode, Reveal, Section, Spotlight],
  templateUrl: './services.html',
  styleUrl: './services.css',
})
export class Services {
  protected readonly services = SERVICES;
}
