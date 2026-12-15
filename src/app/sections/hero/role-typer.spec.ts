import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from '../../shared/media';
import { RoleTyper } from './role-typer';

describe('RoleTyper', () => {
  let fixture: ComponentFixture<RoleTyper>;

  /** Lets `ms` of time pass and brings the page up to date. */
  function wait(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  function create(options: { reducedMotion?: boolean; prerendering?: boolean } = {}): void {
    // The flag by which Angular knows it is prerendering; it then runs no after-render work.
    vi.stubGlobal('ngServerMode', options.prerendering ?? false);
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: options.reducedMotion ?? false }],
    });
    fixture = TestBed.createComponent(RoleTyper);
    fixture.detectChanges();
  }

  const host = () => fixture.nativeElement as HTMLElement;
  const typed = () => host().querySelector('.role-typed') as HTMLElement;
  const caret = () => host().querySelector('.role-caret') as HTMLElement;

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('gives screen readers the role in one piece instead of the animation', () => {
    create();

    expect(host().querySelector('.sr-only')!.textContent).toBe('Full-stack .NET developer');
    expect(typed().getAttribute('aria-hidden')).toBe('true');
  });

  it('is prerendered complete, for visitors whose browser runs no scripts', () => {
    create({ prerendering: true });

    expect(typed().textContent).toBe('Full-stack .NET developer');
    expect(host().classList.contains('live')).toBe(false);
  });

  it('clears the line and waits for the hero to settle before typing', () => {
    create();

    wait(759);

    expect(typed().textContent).toBe('');
    expect(host().classList.contains('live')).toBe(true);
  });

  it('types one character every 46 ms', () => {
    create();

    wait(760);
    expect(typed().textContent).toBe('F');

    wait(46);
    expect(typed().textContent).toBe('Fu');
  });

  it('types the whole role, with ".NET" in the accent colour', () => {
    create();

    // 25 characters: the last one lands 24 keystrokes after the first.
    wait(760 + 24 * 46);

    expect(typed().textContent).toBe('Full-stack .NET developer');
    expect(typed().querySelector('.accent')?.textContent).toBe('.NET');
  });

  it('types the line once and leaves it there', () => {
    create();

    wait(60_000);

    expect(typed().textContent).toBe('Full-stack .NET developer');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('holds the caret steady while typing, then lets it blink out', () => {
    create();

    wait(760);
    expect(caret().classList.contains('done')).toBe(false);

    wait(24 * 46);
    expect(caret().classList.contains('done')).toBe(true);
  });

  it('shows the whole line at once when the visitor prefers reduced motion', () => {
    create({ reducedMotion: true });

    expect(typed().textContent).toBe('Full-stack .NET developer');
    expect(host().classList.contains('live')).toBe(true);

    // Nothing is typed later either.
    wait(100);
    expect(typed().textContent).toBe('Full-stack .NET developer');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops typing once it is removed from the page', () => {
    create();
    wait(760);
    fixture.destroy();

    // A typer that kept going would always have its next keystroke queued.
    expect(vi.getTimerCount()).toBe(0);
  });
});
