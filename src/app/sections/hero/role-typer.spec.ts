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

  function create(options: { reducedMotion?: boolean; active?: boolean } = {}): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: options.reducedMotion ?? false }],
    });
    fixture = TestBed.createComponent(RoleTyper);
    fixture.componentRef.setInput('active', options.active ?? true);
    fixture.detectChanges();
  }

  const typed = () => fixture.nativeElement.querySelector('.role-typed') as HTMLElement;
  const caret = () => fixture.nativeElement.querySelector('.role-caret') as HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    // With no jitter every typed character takes exactly 55 ms.
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('gives screen readers one steady description instead of the animation', () => {
    create();

    expect(fixture.nativeElement.querySelector('.sr-only').textContent).toBe(
      'Full-stack developer: .NET, Angular and React',
    );
    expect(typed().getAttribute('aria-hidden')).toBe('true');
  });

  it('waits for the hero to settle before typing', () => {
    create();

    wait(699);

    expect(typed().textContent).toBe('');
  });

  it('types the first role one character at a time', () => {
    create();

    wait(700);
    expect(typed().textContent).toBe('F');

    wait(55);
    expect(typed().textContent).toBe('Fu');
  });

  it('highlights the specialty and leaves "developer" plain', () => {
    create();

    wait(700 + 19 * 55);

    expect(typed().textContent).toBe('Full-stack developer');
    expect(typed().querySelector('.lime')?.textContent).toBe('Full-stack');
  });

  it('holds the cursor steady while characters appear and blinks it while the role is held', () => {
    create();

    wait(700);
    expect(caret().classList.contains('typing')).toBe(true);

    wait(19 * 55);
    expect(caret().classList.contains('typing')).toBe(false);
  });

  it('holds each role, deletes it, then types the next: Full-stack, .NET, Angular, React and round again', () => {
    create();

    // A role of n characters is fully typed (n - 1) * 55 ms after its first character.
    // The next role starts 1900 ms (hold) + (n - 1) * 30 ms (delete) + 380 ms (pause) later.
    wait(1745);
    expect(typed().textContent).toBe('Full-stack developer');

    wait(5310 - 1745);
    expect(typed().textContent).toBe('.NET developer');

    wait(8860 - 5310);
    expect(typed().textContent).toBe('Angular developer');

    wait(12390 - 8860);
    expect(typed().textContent).toBe('React developer');

    wait(16135 - 12390);
    expect(typed().textContent).toBe('Full-stack developer');
  });

  it('is empty between two roles', () => {
    create();

    // 'Full-stack developer' is typed at 1745, held 1900, and its 20 characters are deleted by 4215.
    wait(4215);

    expect(typed().textContent).toBe('');
  });

  it('pauses while the hero is off screen and carries on when it is back', () => {
    create({ active: false });

    wait(5000);
    expect(typed().textContent).toBe('');

    // It re-checks every 400 ms from the 700 ms mark, so the next check lands at 5100.
    fixture.componentRef.setInput('active', true);
    wait(100);
    expect(typed().textContent).toBe('F');
  });

  it('shows a fixed line and types nothing when the visitor prefers reduced motion', () => {
    create({ reducedMotion: true });

    wait(20_000);

    expect(typed().textContent).toBe('');
    expect(fixture.nativeElement.querySelector('.role-static').textContent).toBe(
      'Full-stack .NET developer',
    );
  });

  it('stops typing once it is removed from the page', () => {
    create();
    wait(700);
    fixture.destroy();

    // A typer that kept going would always have its next keystroke queued.
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
