import { Component, inject } from '@angular/core';
import { PROFILE } from '../../content/profile';
import { copyText } from '../../shared/clipboard';
import { Decode } from '../../shared/decode';
import { DownloadLink } from '../../shared/download-link';
import { LocalTime } from '../../shared/local-time';
import { Magnet, Spotlight } from '../../shared/pointer';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';
import { Toast } from '../../shared/toast';

@Component({
  selector: 'app-contact',
  imports: [Decode, DownloadLink, LocalTime, Magnet, Reveal, Section, Spotlight],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  protected readonly profile = PROFILE;

  private readonly toast = inject(Toast);

  protected async copyEmail(): Promise<void> {
    const copied = await copyText(this.profile.email);
    this.toast.show(copied ? 'Email address copied' : 'Could not copy the address');
  }
}
