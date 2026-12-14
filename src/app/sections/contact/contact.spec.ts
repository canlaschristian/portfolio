import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Toast } from '../../shared/toast';
import { Contact } from './contact';

describe('Contact', () => {
  let fixture: ComponentFixture<Contact>;
  let el: HTMLElement;

  const copyButton = () => el.querySelector<HTMLButtonElement>('.copy')!;
  const linkNamed = (label: string) =>
    [...el.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.includes(label))!;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Contact);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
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
    expect(toast.text()).toBe('Copied to clipboard ✓');
  });

  it('tells visitors who cannot see its icon what the address button does', () => {
    const readOut = [...copyButton().children]
      .filter((part) => part.getAttribute('aria-hidden') !== 'true')
      .map((part) => part.textContent)
      .join(' ');

    expect(readOut).toMatch(/^Copy email address: \S+@\S+$/);
  });

  it('moves the glow of the card to the pointer', () => {
    const card = el.querySelector<HTMLElement>('.cta')!;
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 40, 900, 500));

    card.dispatchEvent(new PointerEvent('pointermove', { clientX: 220, clientY: 140 }));

    expect(card.style.getPropertyValue('--gx')).toBe('200px');
    expect(card.style.getPropertyValue('--gy')).toBe('100px');
  });

  it.each(['LinkedIn', 'GitHub'])('opens %s in a new tab without handing over the page', (site) => {
    const link = linkNamed(site);

    expect(link.getAttribute('href')).toMatch(/^https:\/\//);
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
  });
});
