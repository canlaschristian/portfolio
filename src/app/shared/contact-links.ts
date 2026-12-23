import { Component, signal } from '@angular/core';
import { PROFILE } from '../content/profile';

/** The ways to reach me: at the last stop, and in the short version. */
@Component({
  selector: 'app-contact-links',
  template: `
    <div class="actions">
      <!-- Pointing at it makes the brake lights of the jeepney glow. -->
      <a
        class="btn primary"
        data-brake
        [href]="'mailto:' + profile.email"
        [attr.data-address]="profile.email"
        (click)="isWriting.set(true)"
        >Email me</a
      >
      <a class="btn" [href]="profile.linkedin" [attr.data-address]="profile.linkedin">LinkedIn</a>
      <a class="btn" [href]="profile.github" [attr.data-address]="profile.github">GitHub</a>
      @if (profile.cvUrl; as cv) {
        <a class="btn" download [href]="cv">Download CV</a>
      }
      <p role="status">
        @if (isWriting()) {
          If no email app has opened, write to
          <b class="address">{{ profile.email }}</b>
        }
      </p>
    </div>
  `,
  styleUrl: './contact-links.css',
})
export class ContactLinks {
  protected readonly profile = PROFILE;

  /** Somebody has pressed "Email me". Whether that opens anything depends on their device. */
  protected readonly isWriting = signal(false);
}
