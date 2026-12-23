import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PROFILE } from '../content/profile';
import { ContactLinks } from './contact-links';

describe('ContactLinks', () => {
  let fixture: ComponentFixture<ContactLinks>;
  let el: HTMLElement;

  const names = () => [...el.querySelectorAll('a')].map((link) => link.textContent?.trim());
  const status = () =>
    el.querySelector('[role="status"]')!.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    fixture = TestBed.createComponent(ContactLinks);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('starts an email', () => {
    expect(el.querySelector('a')?.getAttribute('href')).toBe(`mailto:${PROFILE.email}`);
  });

  it('gives the address too, for a computer without an email app', async () => {
    expect(status()).toBe('');
    // jsdom has no email app to open.
    el.addEventListener('click', (event) => event.preventDefault());

    el.querySelector('a')!.click();
    await fixture.whenStable();

    expect(status()).toBe(`If no email app has opened, write to ${PROFILE.email}`);
  });

  it('offers a CV only when there is one', () => {
    const others = ['Email me', 'LinkedIn', 'GitHub'];

    expect(names()).toEqual(PROFILE.cvUrl ? [...others, 'Download CV'] : others);
  });
});
