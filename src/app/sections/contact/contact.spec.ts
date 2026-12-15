import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FINE_POINTER } from '../../shared/media';
import { Toast } from '../../shared/toast';
import { Contact } from './contact';

describe('Contact', () => {
  let fixture: ComponentFixture<Contact>;
  let el: HTMLElement;

  const copyButton = () => el.querySelector<HTMLButtonElement>('.copy')!;
  const linkNamed = (label: string) =>
    [...el.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.includes(label))!;
  const tidy = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: FINE_POINTER, useValue: true }] });
    fixture = TestBed.createComponent(Contact);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('asks the question and answers it: let us talk', () => {
    expect(tidy(el.querySelector('h2')?.textContent)).toBe(
      "Have a project or a role in mind? Let's talk.",
    );
    expect(el.querySelector('h2 .go')?.textContent).toBe("Let's talk.");
  });

  it('opens an email to the address shown on the page', () => {
    const shown = copyButton().querySelector('.mono')?.textContent;

    expect(shown).toContain('@');
    expect(linkNamed('Email me').getAttribute('href')).toBe(`mailto:${shown}`);
  });

  it('copies the address shown on the button and confirms it', async () => {
    const written: string[] = [];
    vi.stubGlobal('navigator', {
      clipboard: { writeText: async (text: string) => void written.push(text) },
    });
    const toast = TestBed.inject(Toast);

    copyButton().click();
    await fixture.whenStable();

    expect(written).toEqual([copyButton().querySelector('.mono')?.textContent]);
    expect(toast.visible()).toBe(true);
    expect(toast.text()).toBe('Email address copied');
  });

  it('says so when the address could not be copied', async () => {
    // No clipboard API here, and jsdom has no older way to copy either.
    vi.stubGlobal('navigator', {});
    const toast = TestBed.inject(Toast);

    copyButton().click();
    await fixture.whenStable();

    expect(toast.text()).toBe('Could not copy the address');
  });

  it('tells visitors who cannot see its icon what the address button does', () => {
    const readOut = [...copyButton().children]
      .filter((part) => part.getAttribute('aria-hidden') !== 'true')
      .map((part) => part.textContent)
      .join(' ');

    expect(readOut).toMatch(/^Copy email address: \S+@\S+$/);
  });

  it('answers what someone about to write would ask first', () => {
    const facts = [...el.querySelectorAll('.cta-facts div')].map((fact) => [
      fact.querySelector('dt')?.textContent,
      tidy(fact.querySelector('dd')?.textContent),
    ]);

    expect(facts).toEqual([
      ['Open to', 'Freelance and full-time work'],
      ['Based in', 'Metro Manila · GMT+8'],
      ['Local time', expect.stringMatching(/^\d{1,2}:\d{2} [AP]M$/)],
    ]);
  });

  it('moves the glow of the card to the pointer', () => {
    const card = el.querySelector<HTMLElement>('.cta')!;
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 40, 900, 500));

    card.dispatchEvent(new PointerEvent('pointermove', { clientX: 220, clientY: 140 }));

    expect(card.style.getPropertyValue('--mx')).toBe('200px');
    expect(card.style.getPropertyValue('--my')).toBe('100px');
  });

  it.each(['LinkedIn', 'GitHub'])('opens %s in a new tab without handing over the page', (site) => {
    const link = linkNamed(site);

    expect(link.getAttribute('href')).toMatch(/^https:\/\//);
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
  });

  it('keeps a place for the CV', () => {
    expect(linkNamed('Download CV')).toBeDefined();
  });
});
