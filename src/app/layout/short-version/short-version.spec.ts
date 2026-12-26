import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EXPERIENCE } from '../../content/experience';
import { PROJECTS } from '../../content/projects';
import { ShortVersion } from './short-version';

describe('ShortVersion', () => {
  let fixture: ComponentFixture<ShortVersion>;
  let sheet: HTMLDialogElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ShortVersion);
    await fixture.whenStable();
    sheet = fixture.nativeElement.querySelector('dialog');
    fixture.componentInstance.open();
  });

  /** The names in the list under a heading. */
  const listed = (heading: string) => {
    const section = [...sheet.querySelectorAll('section')].find(
      (one) => one.querySelector('h3')?.textContent === heading,
    );
    return [...(section?.querySelectorAll('dt') ?? [])].map((name) => name.textContent);
  };

  it('lists the latest job first', () => {
    expect(listed('Experience')).toEqual(
      [...EXPERIENCE].reverse().map(({ title, employer }) => `${title}, ${employer}`),
    );
  });

  it('lists the real projects, which open in a new tab, and none of the samples', () => {
    const real = PROJECTS.filter(({ site }) => site);
    const links = [...sheet.querySelectorAll<HTMLAnchorElement>('dl a')];

    expect(listed('Projects')).toEqual(real.map(({ title }) => title));
    expect(links.map(({ href, target }) => [href, target])).toEqual(
      real.map(({ site }) => [`https://${site}/`, '_blank']),
    );
  });

  it('says of a real project what it is, what it is made with and where it is', () => {
    const descriptions = [...sheet.querySelectorAll('dd:has(a)')].map(({ textContent }) =>
      textContent.replace(/[ \n]+/g, ' ').trim(),
    );

    expect(descriptions).toEqual(
      PROJECTS.filter(({ site }) => site).map(
        ({ summary, tools, site }) =>
          `${summary} Built with ${tools}. ${site} (opens in a new tab)`,
      ),
    );
  });

  it('closes with its button', () => {
    sheet.querySelector('button')!.click();

    expect(sheet.open).toBe(false);
  });

  describe('when the visitor presses', () => {
    const text = () => sheet.querySelector<HTMLElement>('article p')!;

    /** Presses one element, and clicks another if the pointer has moved until it is let go. */
    function press(from: HTMLElement, clicked = from): void {
      from.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      clicked.click();
    }

    it('closes if that was beside it', () => {
      press(sheet);

      expect(sheet.open).toBe(false);
    });

    it('stays open if that was on it', () => {
      press(text());

      expect(sheet.open).toBe(true);
    });

    it('stays open if they select text on it and let go beside it', () => {
      // The browser reports a click on what holds both places, which is the dialog.
      press(text(), sheet);

      expect(sheet.open).toBe(true);
    });
  });

  it('closes when the visitor goes back', () => {
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(sheet.open).toBe(false);
  });
});
