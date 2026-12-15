import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from '../../shared/media';
import { About, litWords } from './about';

describe('litWords', () => {
  /** A 20-word paragraph on a 1000px-high screen that comes to rest 300px from the top. */
  const lit = (top: number, restTop = 300) => litWords(top, 1000, restTop, 20);

  it('lights none while the paragraph is still at the bottom of the screen', () => {
    expect(lit(900)).toBe(0);
  });

  it('lights them one after another as the paragraph travels up', () => {
    expect(lit(700)).toBeGreaterThan(0);
    expect(lit(700)).toBeLessThan(lit(500));
    expect(lit(500)).toBeLessThan(20);
  });

  it('has lit them all by the time the paragraph is a third of the way down the screen', () => {
    expect(lit(350)).toBe(20);
  });

  it('keeps them lit as the paragraph scrolls on and away', () => {
    expect(lit(-400)).toBe(20);
  });

  it('has lit them all where the paragraph comes to rest, even low on the screen', () => {
    // A screen-high section can leave the paragraph resting 600px down.
    expect(lit(600, 600)).toBe(20);
    expect(lit(900, 600)).toBe(0);
  });
});

describe('About', () => {
  let fixture: ComponentFixture<About>;
  let el: HTMLElement;

  const statement = () => el.querySelector<HTMLElement>('.statement')!;
  const litCount = () => el.querySelectorAll('.statement .w.on').length;

  function create(reducedMotion = false): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: reducedMotion }],
    });
    fixture = TestBed.createComponent(About);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  /** Scrolls the paragraph to `top` pixels from the top of a 1000px-high screen. */
  function scrollParagraphTo(top: number): void {
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(statement(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 900, 150));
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

  it('is the section the navigation calls About', () => {
    create();

    expect(el.querySelector('section')?.id).toBe('about');
  });

  it('sums his path up in the heading', () => {
    create();

    expect(el.querySelector('h2')?.textContent?.trim()).toBe(
      'From reviewing apps to building them.',
    );
  });

  it('tells the story in one paragraph, readable as a sentence', () => {
    create();

    expect(statement().textContent?.trim()).toBe(
      'Started out checking apps for Google Play. Now I design, build and test them with .NET, Angular and Ionic.',
    );
  });

  it('backs it with three figures: years of experience, the start, and the local time', () => {
    create();

    const labels = [...el.querySelectorAll('.fact dt')].map((dt) => dt.textContent?.trim());

    expect(labels).toEqual([
      'years building full-stack apps',
      'started in tech',
      'in Metro Manila right now · GMT+8',
    ]);
    expect(el.querySelector('.fact dd .sr-only')?.textContent).toBe('3+');
    expect(el.querySelector('.fact app-local-time')).not.toBeNull();
  });

  it('lists four ways he works, each with where it comes from', () => {
    create();

    const traits = [...el.querySelectorAll('.trait')].map((trait) => [
      trait.querySelector('h4')?.textContent,
      trait.querySelector('small')?.textContent?.trim(),
    ]);

    expect(traits).toEqual([
      ['Quality-minded', 'From Accenture · Global-health'],
      ['Client-facing', 'From iRely · B3Advisors'],
      ['Agile teamwork', 'From iRely'],
      ['AI-assisted development', 'From Global-health'],
    ]);
  });

  describe('the paragraph', () => {
    it('starts unlit while it is below the screen', () => {
      create();

      scrollParagraphTo(1200);

      expect(litCount()).toBe(0);
    });

    it('lights up word by word as it is scrolled into view', () => {
      create();

      scrollParagraphTo(600);
      const halfway = litCount();
      scrollParagraphTo(100);

      expect(halfway).toBeGreaterThan(0);
      expect(halfway).toBeLessThan(19);
      expect(litCount()).toBe(19);
    });

    it('is lit from the start for visitors who prefer reduced motion', () => {
      create(true);

      expect(litCount()).toBe(19);
    });
  });
});
