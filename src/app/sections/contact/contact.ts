import { Component, inject } from '@angular/core';
import { PROFILE } from '../../content/profile';
import { copyText } from '../../shared/clipboard';
import { DownloadLink } from '../../shared/download-link';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';
import { Toast } from '../../shared/toast';

@Component({
  selector: 'app-contact',
  imports: [DownloadLink, Reveal, Section],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  protected readonly profile = PROFILE;

  private readonly toast = inject(Toast);

  protected async copyEmail(): Promise<void> {
    await copyText(this.profile.email);
    this.toast.show('Copied to clipboard ✓');
  }

  /** Moves the card's lime glow to where the pointer is. */
  protected moveGlow(event: PointerEvent): void {
    const card = event.currentTarget as HTMLElement;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--gx', `${event.clientX - box.left}px`);
    card.style.setProperty('--gy', `${event.clientY - box.top}px`);
  }
}
