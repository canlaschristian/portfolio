import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SectionTracker } from '../../shared/section-tracker';
import { Nav } from './nav';

describe('Nav', () => {
  let fixture: ComponentFixture<Nav>;
  let el: HTMLElement;
  let tracker: SectionTracker;

  const header = () => el.querySelector<HTMLElement>('.nav')!;
  const progress = () => el.querySelector<HTMLElement>('.progress')!;
  const pill = () => el.querySelector<HTMLElement>('.nav-pill')!;
  const menu = () => el.querySelector<HTMLElement>('#menu')!;
  const menuButton = () => el.querySelector<HTMLButtonElement>('.menu-btn')!;
  const link = (label: string) =>
    [...el.querySelectorAll<HTMLAnchorElement>('.nav-links a')].find(
      (a) => a.textContent?.trim() === label,
    )!;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Nav);
    await fixture.whenStable();
    el = fixture.nativeElement;
    tracker = TestBed.inject(SectionTracker);
  });

  describe('logo', () => {
    const logo = () => el.querySelector<HTMLAnchorElement>('.logo')!;

    it('takes the visitor back to the top of the page', () => {
      expect(logo().getAttribute('href')).toBe('#top');
    });

    it('is read out as his name rather than as the letters "cc_"', () => {
      const readOut = [...logo().children]
        .filter((part) => part.getAttribute('aria-hidden') !== 'true')
        .map((part) => part.textContent);

      expect(readOut).toEqual(['Christian Canlas, back to top']);
      expect(logo().querySelector('[aria-hidden="true"]')?.textContent).toBe('cc_');
    });
  });

  describe('section links', () => {
    it('links to each section of the page', () => {
      const targets = [...el.querySelectorAll('.nav-links a')].map((a) => a.getAttribute('href'));

      expect(targets).toEqual(['#about', '#services', '#work', '#experience', '#stack']);
    });

    it('marks the link of the section being read as the current one', async () => {
      tracker.active.set('work');
      await fixture.whenStable();

      expect(link('Work').getAttribute('aria-current')).toBe('true');
      expect(link('Services').hasAttribute('aria-current')).toBe(false);
    });

    it('slides the pill in behind the highlighted link', async () => {
      tracker.active.set('work');
      await fixture.whenStable();

      expect(pill().style.opacity).toBe('1');
    });

    it('gives the pill the size and position of that link', async () => {
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(65);
      vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(89);

      tracker.active.set('work');
      await fixture.whenStable();
      vi.restoreAllMocks();

      expect(pill().style.width).toBe('65px');
      expect(pill().style.transform).toBe('translateX(89px)');
    });

    it('hides the pill on sections that have no link, like the hero', async () => {
      tracker.active.set('work');
      await fixture.whenStable();
      tracker.active.set('top');
      await fixture.whenStable();

      expect(pill().style.opacity).toBe('0');
      expect(el.querySelector('.nav-links a[aria-current]')).toBeNull();
    });
  });

  describe('while scrolling', () => {
    /** Pretends the page is `pageHeight` tall in a 1000px window, scrolled to `y`. */
    async function scrollTo(y: number, pageHeight = 3000): Promise<void> {
      vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(pageHeight);
      vi.stubGlobal('innerHeight', 1000);
      vi.stubGlobal('scrollY', y);
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    }

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('stays full width at the top of the page', async () => {
      await scrollTo(40);

      expect(header().classList.contains('scrolled')).toBe(false);
    });

    it('shrinks into a floating bar once the page is scrolled', async () => {
      await scrollTo(41);

      expect(header().classList.contains('scrolled')).toBe(true);
    });

    it('fills the progress bar in step with the scroll position', async () => {
      await scrollTo(500);

      expect(progress().style.transform).toBe('scaleX(0.25)');
    });

    it('never overfills the progress bar', async () => {
      await scrollTo(2600);

      expect(progress().style.transform).toBe('scaleX(1)');
    });

    it('leaves the progress bar empty on a page too short to scroll', async () => {
      await scrollTo(0, 1000);

      expect(progress().style.transform).toBe('scaleX(0)');
    });
  });

  describe('mobile menu', () => {
    async function openMenu(): Promise<void> {
      menuButton().click();
      await fixture.whenStable();
    }

    beforeEach(() => {
      // The menu button only shows on phone-sized screens. jsdom ignores the media query
      // that reveals it there and, like a browser, will not focus a hidden element.
      menuButton().style.display = 'grid';
    });

    it('is closed at first', () => {
      expect(menu().classList.contains('open')).toBe(false);
      expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    });

    it('keeps its links away from keyboard and screen readers while closed', () => {
      expect(menu().hasAttribute('inert')).toBe(true);
    });

    it('opens from the menu button', async () => {
      await openMenu();

      expect(menu().classList.contains('open')).toBe(true);
      expect(menu().hasAttribute('inert')).toBe(false);
      expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    });

    it('names the button for what pressing it will do', async () => {
      expect(menuButton().getAttribute('aria-label')).toBe('Open menu');

      await openMenu();

      expect(menuButton().getAttribute('aria-label')).toBe('Close menu');
    });

    it('closes when the button is pressed again', async () => {
      await openMenu();
      menuButton().click();
      await fixture.whenStable();

      expect(menu().classList.contains('open')).toBe(false);
    });

    it('lists every section plus contact', () => {
      const targets = [...menu().querySelectorAll('a')].map((a) => a.getAttribute('href'));

      expect(targets).toEqual([
        '#about',
        '#services',
        '#work',
        '#experience',
        '#stack',
        '#contact',
      ]);
    });

    it('is a navigation landmark of its own, told apart from the bar by its name', () => {
      expect(menu().tagName).toBe('NAV');
      expect(menu().getAttribute('aria-label')).toBe('Menu');
    });

    it('closes after a link is chosen', async () => {
      await openMenu();
      menu().querySelector('a')!.click();
      await fixture.whenStable();

      expect(menu().classList.contains('open')).toBe(false);
    });

    it('closes on Escape and hands focus back to the button', async () => {
      await openMenu();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();

      expect(menu().classList.contains('open')).toBe(false);
      expect(document.activeElement).toBe(menuButton());
    });

    it('leaves focus alone on Escape while already closed', async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();

      expect(document.activeElement).not.toBe(menuButton());
    });

    it('closes when the visitor clicks elsewhere on the page', async () => {
      await openMenu();
      document.body.click();
      await fixture.whenStable();

      expect(menu().classList.contains('open')).toBe(false);
    });

    it('stays open when the click lands inside the menu', async () => {
      await openMenu();
      menu().click();
      await fixture.whenStable();

      expect(menu().classList.contains('open')).toBe(true);
    });
  });
});
