import { Component, ElementRef, viewChild } from '@angular/core';
import { EXPERIENCE } from '../../content/experience';
import { PROFILE } from '../../content/profile';
import { PROJECTS } from '../../content/projects';
import { BACK_END, FRONT_END } from '../../content/tools';
import { ContactLinks } from '../../shared/contact-links';

/** Everything on one sheet, for somebody in a hurry. It is also what a printer gets. */
@Component({
  selector: 'app-short-version',
  imports: [ContactLinks],
  templateUrl: './short-version.html',
  styleUrl: './short-version.css',
  // Back to where the visitor was, which is behind the sheet.
  host: { '(window:popstate)': 'close()' },
})
export class ShortVersion {
  private readonly sheet = viewChild.required<ElementRef<HTMLDialogElement>>('sheet');

  protected readonly name = PROFILE.name;
  protected readonly tools = [...BACK_END, ...FRONT_END].join(', ');
  /** The latest job first. */
  protected readonly jobs = [...EXPERIENCE].reverse();
  /** Only the real ones, which can be visited. */
  protected readonly projects = PROJECTS.filter(({ site }) => site);

  /** Where the pointer went down. Somebody who selects text may let it go somewhere else. */
  protected pressed: EventTarget | null = null;

  open(): void {
    const sheet = this.sheet().nativeElement;
    sheet.showModal();
    sheet.scrollTop = 0;
  }

  close(): void {
    this.sheet().nativeElement.close();
  }

  /** The dark around the sheet belongs to the dialog too; everything on it is in the article. */
  protected closeOutside(event: MouseEvent): void {
    const sheet = this.sheet().nativeElement;
    if (event.target === sheet && this.pressed === sheet) {
      this.close();
    }
  }
}
