import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DownloadLink } from './download-link';

@Component({
  imports: [DownloadLink],
  template: `
    <a id="pending" [appDownloadLink]="null">CV</a>
    <a id="ready" [appDownloadLink]="'christian-canlas-cv.pdf'">CV</a>
  `,
})
class Host {}

describe('DownloadLink', () => {
  let pending: HTMLAnchorElement;
  let ready: HTMLAnchorElement;
  /** Whether the directive had cancelled the last click by the time it bubbled up. */
  let cancelled: boolean | undefined;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    pending = fixture.nativeElement.querySelector('#pending');
    ready = fixture.nativeElement.querySelector('#ready');

    cancelled = undefined;
    fixture.nativeElement.addEventListener('click', (event: Event) => {
      cancelled = event.defaultPrevented;
      event.preventDefault(); // jsdom cannot follow real links
    });
  });

  describe('while the file does not exist yet', () => {
    it('stays focusable by pointing at the page itself', () => {
      expect(pending.getAttribute('href')).toBe('#');
    });

    it('swallows clicks, so the page does not jump', () => {
      pending.click();

      expect(cancelled).toBe(true);
    });

    it('offers nothing to save', () => {
      expect(pending.hasAttribute('download')).toBe(false);
    });
  });

  describe('once the file exists', () => {
    it('points at the file', () => {
      expect(ready.getAttribute('href')).toBe('christian-canlas-cv.pdf');
    });

    it('lets clicks through', () => {
      ready.click();

      expect(cancelled).toBe(false);
    });

    it('saves the file instead of leaving the page', () => {
      expect(ready.hasAttribute('download')).toBe(true);
    });
  });
});
