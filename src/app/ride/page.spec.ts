import { TestBed } from '@angular/core/testing';
import { App } from '../app';
import { findPage } from './page';

describe('findPage', () => {
  it('finds every part of the page that the ride needs', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const page = findPage(document);

    expect(page.sections).toHaveLength(6);
    expect(page.fronts).toHaveLength(6);
    expect(page.copies).toHaveLength(6);
    expect(page.beats).toHaveLength(3);
    expect(page.labels).toHaveLength(3);
    expect(page.kerbSeats).toHaveLength(8);
    expect(page.farSeats).toHaveLength(8);
    expect(page.years).toHaveLength(5);
    expect(page.jobs).toHaveLength(5);
    expect(page.shots).toHaveLength(3);
    // "Email me" at the last stop, and in the short version.
    expect(page.brakes).toHaveLength(2);
  });

  it('says what is missing', () => {
    expect(() => findPage(document.implementation.createHTMLDocument())).toThrow('"#ride"');
  });
});
