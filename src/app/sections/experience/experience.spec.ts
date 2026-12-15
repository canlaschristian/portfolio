import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from '../../shared/media';
import { Experience, filledShare, readingLine } from './experience';

describe('readingLine', () => {
  it('sits 62% of the way down the screen while there is plenty of the section left', () => {
    expect(readingLine(1000, 2400)).toBe(620);
  });

  it('moves down as the end of the section comes up to the bottom of the screen', () => {
    // 200px left to scroll: 180px of the last 380px are used up.
    expect(readingLine(1000, 1200)).toBe(800);
  });

  it('is at the bottom of the screen once the section can scroll no further', () => {
    expect(readingLine(1000, 1000)).toBe(1000);
  });

  it('stays there after the section has scrolled past', () => {
    expect(readingLine(1000, 400)).toBe(1000);
  });
});

describe('filledShare', () => {
  it('is empty while the line of the timeline starts below the reading line', () => {
    expect(filledShare(620, 700, 1500)).toBe(0);
  });

  it('is the share of the line that lies above the reading line', () => {
    expect(filledShare(620, 320, 1500)).toBe(0.2);
  });

  it('is full once the whole line is above it', () => {
    expect(filledShare(620, -1200, 1500)).toBe(1);
  });

  it('is empty for a line with no length, as before the page is laid out', () => {
    expect(filledShare(620, 0, 0)).toBe(0);
  });
});

describe('Experience', () => {
  let fixture: ComponentFixture<Experience>;
  let el: HTMLElement;

  const items = () => [...el.querySelectorAll<HTMLElement>('.tl-item')];
  const roles = () => items().slice(1);
  const texts = (root: Element, selector: string) =>
    [...root.querySelectorAll(selector)].map((node) =>
      node.textContent?.replace(/\s+/g, ' ').trim(),
    );
  const rail = () => el.querySelector<HTMLElement>('.tl-rail')!;
  const reached = () => items().map((item) => item.classList.contains('on'));

  function create(options: { reducedMotion?: boolean; prerendering?: boolean } = {}): void {
    // The flag by which Angular knows it is prerendering; it then runs no after-render work.
    vi.stubGlobal('ngServerMode', options.prerendering ?? false);
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: options.reducedMotion ?? false }],
    });
    fixture = TestBed.createComponent(Experience);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  /**
   * Lays the timeline out on a 1000px-high screen: its line runs from `railTop` for
   * 1200px, with a dot every 200px from its top, and the section ends 100px below it.
   */
  function scrollTimelineTo(railTop: number): void {
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(rail(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, railTop, 1, 1200));
    vi.spyOn(el.querySelector('section')!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, railTop - 300, 1200, 1600),
    );
    el.querySelectorAll('.tl-dot').forEach((dot, index) =>
      vi
        .spyOn(dot, 'getBoundingClientRect')
        .mockReturnValue(new DOMRect(0, railTop + index * 200 - 5, 10, 10)),
    );
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(16);
    fixture.detectChanges();
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('is the section the navigation calls Experience', () => {
    create();

    expect(el.querySelector('section')?.id).toBe('experience');
  });

  it('sums the path up in the heading', () => {
    create();

    expect(texts(el, 'h2')).toEqual(["Where I've worked. Five roles, each a step up."]);
  });

  it('opens the timeline with what comes next: an invitation to get in touch', () => {
    create();
    const next = items()[0];

    expect(texts(next, '.tl-year')).toEqual(['Next']);
    expect(texts(next, 'h3')).toEqual(['Your team, or your project.']);
    expect(texts(next, 'p')).toEqual(['Available for freelance and full-time work.']);
    expect(next.querySelector('a')?.getAttribute('href')).toBe('#contact');
  });

  it('lists the five roles, the latest first', () => {
    create();

    expect(texts(el, '.tl-card h3').slice(1)).toEqual([
      'Full-stack Developer',
      'Application Developer',
      'Junior Application Developer',
      'Freelance WordPress Developer',
      'Media Review Analyst',
    ]);
  });

  it('places each role at its employer, with its dates', () => {
    create();

    expect(texts(el, '.tl-co')).toEqual([
      'Global-health Jun 2025 – Sep 2026',
      'iRely Sep 2024 – May 2025',
      'iRely Mar 2023 – Aug 2024',
      'B3Advisors Jul 2022 – Mar 2023',
      'Accenture Jul 2021 – Apr 2022',
    ]);
  });

  it('puts the years beside the line', () => {
    create();

    expect(texts(el, '.tl-year')).toEqual([
      'Next',
      '2025–26',
      '2024–25',
      '2023–24',
      '2022–23',
      '2021–22',
    ]);
  });

  it('names each step of the path', () => {
    create();

    expect(texts(el, '.tl-chapter')).toEqual([
      'Next chapter',
      'End to end',
      'Stepping up',
      'Going full-stack',
      'First builds',
      'Where it started',
    ]);
  });

  it('shows what was done in a role and with which tools', () => {
    create();
    const junior = roles()[2];

    expect(texts(junior, '.tl-list li')).toEqual([
      'Built Ionic Angular mobile apps and ASP.NET Web APIs.',
      'Designed and optimized SQL Server queries.',
    ]);
    expect(texts(junior, '.tag')).toEqual(['Ionic Angular', 'ASP.NET Web API', 'SQL Server']);
  });

  it('brings every entry in as it scrolls into view', () => {
    create();

    expect(items().every((item) => item.classList.contains('rv'))).toBe(true);
  });

  describe('the line', () => {
    it('is prerendered complete, for visitors whose browser runs no scripts', () => {
      create({ prerendering: true });

      expect(reached()).toEqual([true, true, true, true, true, true]);
      expect(rail().style.getPropertyValue('--tl')).toBe('');
    });

    it('is empty while the timeline is still below the reading line', () => {
      create();

      scrollTimelineTo(800);

      expect(rail().style.getPropertyValue('--tl')).toBe('0.0000');
      expect(reached()).toEqual([false, false, false, false, false, false]);
    });

    it('fills down to the reading line, 62% of the way down the screen', () => {
      create();

      // 320px of the 1200px line are above the reading line at 620px.
      scrollTimelineTo(300);

      expect(rail().style.getPropertyValue('--tl')).toBe('0.2667');
    });

    it('lights up the entries it has reached', () => {
      create();

      // The dots sit at 300, 500, 700, …: two of them are above 620px.
      scrollTimelineTo(300);

      expect(reached()).toEqual([true, true, false, false, false, false]);
    });

    it('reaches the last entry by the time the section can scroll no further', () => {
      create();

      // The section ends 1300px below the top of the line: here, at the bottom of the screen.
      scrollTimelineTo(-300);

      expect(reached()).toEqual([true, true, true, true, true, true]);
    });

    it('stays complete for visitors who prefer reduced motion', () => {
      create({ reducedMotion: true });

      expect(reached()).toEqual([true, true, true, true, true, true]);
      expect(rail().style.getPropertyValue('--tl')).toBe('');
    });
  });
});
