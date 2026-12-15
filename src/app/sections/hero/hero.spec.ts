import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useFakeCanvas } from '../../../testing/fake-canvas';
import { intersect } from '../../../testing/fake-intersection-observer';
import { FINE_POINTER, REDUCED_MOTION } from '../../shared/media';
import { Motion } from '../../shared/motion';
import { Hero } from './hero';

describe('Hero', () => {
  let fixture: ComponentFixture<Hero>;
  let el: HTMLElement;

  const hero = () => el.querySelector('section')!;
  const codeWindow = () => el.querySelector<HTMLElement>('.code-tilt')!;
  const linkNamed = (label: string) =>
    [...el.querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent?.includes(label))!;

  function create(device: { finePointer?: boolean; reducedMotion?: boolean } = {}): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: FINE_POINTER, useValue: device.finePointer ?? false },
        { provide: REDUCED_MOTION, useValue: device.reducedMotion ?? false },
      ],
    });
    fixture = TestBed.createComponent(Hero);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  /**
   * Moves the pointer to a spot on a 1600 by 800 screen, where the code window is
   * 400 by 300 with its centre at 800, 350.
   */
  function pointTo(x: number, y: number): void {
    vi.stubGlobal('innerWidth', 1600);
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(codeWindow(), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(600, 200, 400, 300),
    );
    hero().dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('motion-off');
  });

  it('introduces Christian by name', () => {
    create();

    expect(el.querySelector('h1')?.textContent).toBe('ChristianCanlas.');
  });

  it('says he is available for work', () => {
    create();

    expect(el.querySelector('.status')?.textContent?.trim()).toBe(
      'Available for freelance & full-time',
    );
  });

  it('says in one sentence what he builds and where he is', () => {
    create();

    expect(el.querySelector('.hero-sub')?.textContent?.trim()).toBe(
      'I build ASP.NET APIs and Angular apps, from requirements to tested release. ' +
        '3+ years in production, based in Metro Manila.',
    );
  });

  it('offers his experience as the next step', () => {
    create();

    expect(linkNamed('See my experience').getAttribute('href')).toBe('#experience');
  });

  it('offers his CV next to it', () => {
    create();

    expect(linkNamed('Download CV')).toBeDefined();
  });

  it.each([
    ['GitHub', /^https:\/\/github\.com\//],
    ['LinkedIn', /^https:\/\/www\.linkedin\.com\//],
    ['Email', /^mailto:.+@.+/],
  ])('links to %s', (label, destination) => {
    create();

    expect(linkNamed(label).getAttribute('href')).toMatch(destination);
  });

  it('points the scroll hint at the section that follows', () => {
    create();

    const hint = el.querySelector<HTMLAnchorElement>('.scroll-hint')!;

    expect(hint.getAttribute('href')).toBe('#about');
    expect(hint.getAttribute('aria-label')).toBe('Scroll to About');
  });

  it('floats the logos of .NET, Angular and Ionic in front of the code window', () => {
    create();

    const logos = [...el.querySelectorAll<HTMLImageElement>('.float-chip img')].map((img) =>
      img.getAttribute('src'),
    );

    expect(logos).toEqual(['icons/dotnet.svg', 'icons/angular.svg', 'icons/ionic.svg']);
  });

  describe('dot grid', () => {
    it('stops animating while the hero is scrolled out of view, and resumes when back', () => {
      const canvas = useFakeCanvas();
      create();

      intersect(hero(), false);
      fixture.detectChanges();
      vi.advanceTimersByTime(16); // lets a frame that was already queued finish
      const drawn = canvas.frames;
      vi.advanceTimersByTime(1000);
      expect(canvas.frames).toBe(drawn);

      intersect(hero(), true);
      fixture.detectChanges();
      vi.advanceTimersByTime(160);
      expect(canvas.frames).toBe(drawn + 10);
    });

    it('holds still while the visitor has paused motion', () => {
      const canvas = useFakeCanvas();
      create();

      TestBed.inject(Motion).toggle();
      fixture.detectChanges();
      const drawn = canvas.frames;
      vi.advanceTimersByTime(1000);

      expect(canvas.frames).toBe(drawn);
    });
  });

  describe('code window', () => {
    it('leans towards the pointer on a device with a mouse', () => {
      create({ finePointer: true });

      // A quarter of the way from the window's centre to the right edge of the screen,
      // and a quarter of the way up: 7deg * 0.25 sideways, 6deg * 0.25 upwards.
      pointTo(1000, 250);

      expect(codeWindow().style.transform).toBe('rotateY(1.75deg) rotateX(1.5deg)');
    });

    it('never leans further than it does at the edge of the screen', () => {
      create({ finePointer: true });

      pointTo(5000, 350);

      expect(codeWindow().style.transform).toBe('rotateY(7deg) rotateX(0deg)');
    });

    it('settles back when the pointer leaves the hero', () => {
      create({ finePointer: true });
      pointTo(1000, 250);

      hero().dispatchEvent(new PointerEvent('pointerleave'));

      expect(codeWindow().style.transform).toBe('');
    });

    it('stays put on touch screens', () => {
      create({ finePointer: false });

      pointTo(1000, 250);

      expect(codeWindow().style.transform).toBe('');
    });

    it('stays put for visitors who prefer reduced motion', () => {
      create({ finePointer: true, reducedMotion: true });

      pointTo(1000, 250);

      expect(codeWindow().style.transform).toBe('');
    });

    it('stays put while the visitor has paused motion', () => {
      create({ finePointer: true });
      TestBed.inject(Motion).toggle();

      pointTo(1000, 250);

      expect(codeWindow().style.transform).toBe('');
    });
  });
});
