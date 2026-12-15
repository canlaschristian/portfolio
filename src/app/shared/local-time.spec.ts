import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LocalTime } from './local-time';

describe('LocalTime', () => {
  let fixture: ComponentFixture<LocalTime>;

  /** Clock text with the narrow no-break space some systems put before AM/PM normalised. */
  const clock = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s/g, ' ');

  function createAt(isoTime: string): void {
    vi.setSystemTime(new Date(isoTime));
    fixture = TestBed.createComponent(LocalTime);
    fixture.detectChanges();
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the time in Manila, eight hours ahead of UTC', () => {
    createAt('2026-12-14T00:05:00Z');

    expect(clock()).toBe('8:05 AM');
  });

  it('rolls over midnight in Manila rather than in UTC', () => {
    createAt('2026-12-14T16:30:00Z');

    expect(clock()).toBe('12:30 AM');
  });

  it('keeps itself up to date', () => {
    createAt('2026-12-14T00:05:50Z');

    vi.advanceTimersByTime(15_000);
    fixture.detectChanges();

    expect(clock()).toBe('8:06 AM');
  });

  it('stops ticking once it is removed from the page', () => {
    createAt('2026-12-14T00:05:00Z');
    fixture.destroy();

    // A clock that kept ticking would always have its next update queued.
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
