import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useFakeCanvas } from '../../../testing/fake-canvas';
import { intersect } from '../../../testing/fake-intersection-observer';
import { FINE_POINTER, REDUCED_MOTION } from '../../shared/media';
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

  /** Moves the pointer to a spot in a hero that is 1000px wide and 800px tall. */
  function pointTo(x: number, y: number): void {
    vi.spyOn(hero(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 800));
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

  it('offers his work as the next step', () => {
    create();

    expect(linkNamed('See my work').getAttribute('href')).toBe('#work');
  });

  it.each([
    ['GitHub', /^https:\/\/github\.com\//],
    ['LinkedIn', /^https:\/\/www\.linkedin\.com\//],
    ['Email', /^mailto:.+@.+/],
  ])('links to %s', (label, destination) => {
    create();

    expect(linkNamed(label).getAttribute('href')).toMatch(destination);
  });

  describe('while scrolled out of view', () => {
    it('stops typing roles, and resumes when back', () => {
      create();
      const typed = () => el.querySelector('.role-typed')!.textContent;

      intersect(hero(), false);
      fixture.detectChanges();
      vi.advanceTimersByTime(5000);
      fixture.detectChanges();
      expect(typed()).toBe('');

      // The typer re-checks every 400 ms from the 700 ms mark, so the next check lands at 5100.
      intersect(hero(), true);
      fixture.detectChanges();
      vi.advanceTimersByTime(100);
      fixture.detectChanges();
      expect(typed()).toBe('F');
    });

    it('stops animating the dot grid, and resumes when back', () => {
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
  });

  describe('code window', () => {
    it('leans towards the pointer on a device with a mouse', () => {
      create({ finePointer: true });

      // Three quarters across and a quarter down: 12deg * 0.25 sideways, 9deg * 0.25 upwards.
      pointTo(750, 200);

      expect(codeWindow().style.transform).toBe('rotateY(3deg) rotateX(2.25deg)');
    });

    it('settles back when the pointer leaves the hero', () => {
      create({ finePointer: true });
      pointTo(750, 200);

      hero().dispatchEvent(new PointerEvent('pointerleave'));

      expect(codeWindow().style.transform).toBe('');
    });

    it('stays put on touch screens', () => {
      create({ finePointer: false });

      pointTo(750, 200);

      expect(codeWindow().style.transform).toBe('');
    });

    it('stays put for visitors who prefer reduced motion', () => {
      create({ finePointer: true, reducedMotion: true });

      pointTo(750, 200);

      expect(codeWindow().style.transform).toBe('');
    });
  });
});
