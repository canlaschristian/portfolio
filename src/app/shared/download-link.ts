import { Directive, input } from '@angular/core';

/**
 * A link to a file that may not exist yet (the CV, for now).
 * Until it does, the link keeps its place in the layout but does nothing when clicked.
 */
@Directive({
  selector: 'a[appDownloadLink]',
  host: {
    '[attr.href]': 'url() ?? "#"',
    // Saves the file instead of opening it in place of the page.
    '[attr.download]': 'url() ? "" : null',
    '(click)': 'onClick($event)',
  },
})
export class DownloadLink {
  /** Address of the file, or `null` while there is none. */
  readonly url = input.required<string | null | undefined>({ alias: 'appDownloadLink' });

  protected onClick(event: Event): void {
    if (!this.url()) {
      event.preventDefault();
    }
  }
}
