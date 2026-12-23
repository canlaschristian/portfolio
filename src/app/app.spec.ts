import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { EXPERIENCE } from './content/experience';
import { PROJECTS } from './content/projects';
import { SERVICES } from './content/services';
import { BACK_END, FRONT_END } from './content/tools';
import { HALTS, PARTS, SECTIONS } from './shared/places';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  const all = (selector: string) => [...page.querySelectorAll<HTMLElement>(selector)];
  const textOf = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = fixture.nativeElement;
  });

  it('goes from the first screen to the contact details in six sections', () => {
    expect(all('main section').map(({ id }) => id)).toEqual([...SECTIONS]);
  });

  it('has one main heading, and one for each section after the first screen', () => {
    expect(all('h1').map(textOf)).toEqual(['Christian Canlas, Full-stack .NET developer']);
    expect(all('main h2').map(textOf)).toEqual([
      'What I do',
      'Tools',
      'Experience',
      'Projects',
      'Stop here to get in touch',
    ]);
  });

  it('shows all services, tools, jobs and projects', () => {
    expect(all('.beats h3').map(textOf)).toEqual(SERVICES.map(({ title }) => title));
    expect(all('.seats li').map(textOf)).toEqual([...BACK_END, ...FRONT_END]);
    expect(all('.job h3').map(textOf)).toEqual(EXPERIENCE.map(({ title }) => title));
    expect(all('.project h3').map(textOf)).toEqual(PROJECTS.map(({ title }) => title));
  });

  it('has a target for every link that stays on the page', () => {
    const links = all('a[href^="#"]').map((link) => link.getAttribute('href')!.slice(1));

    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((id) => !document.getElementById(id))).toEqual([]);
  });

  it('says in plain English what each Filipino phrase means', () => {
    for (const phrase of all('.lead b[lang="fil"]')) {
      expect(textOf(phrase.parentElement!)).toMatch(/^\S+( \S+)? means “/);
    }
  });

  it('shows the same on the plain page as in the ride, one part for each finished picture', () => {
    expect(PARTS.map((selector) => all(selector).length)).toEqual(
      HALTS.map(({ length }) => length),
    );
  });

  it('stays a plain page with a picture of the jeepney where the ride cannot run', async () => {
    await vi.waitFor(() => expect(all('.picture')).toHaveLength(1));

    expect(document.documentElement.classList.contains('flat')).toBe(true);
  });

  it('opens the short version from the menu and from the first screen', async () => {
    const sheet = page.querySelector('dialog')!;

    for (const place of ['.menu', '#top']) {
      const button = all(`${place} button`).find((one) => textOf(one) === 'Short version')!;
      expect(sheet.open).toBe(false);

      button.click();

      expect(sheet.open).toBe(true);
      sheet.close();
    }
  });
});
