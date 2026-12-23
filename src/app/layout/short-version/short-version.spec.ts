import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EXPERIENCE } from '../../content/experience';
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

  it('lists the latest job first', () => {
    const jobs = [...sheet.querySelectorAll('dt')].map((job) => job.textContent);

    expect(jobs).toEqual(
      [...EXPERIENCE].reverse().map(({ title, employer }) => `${title}, ${employer}`),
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
