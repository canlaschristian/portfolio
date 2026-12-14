import { ComponentFixture, TestBed } from '@angular/core/testing';
import { removeFakeFonts, useFakeFonts } from '../../../testing/fake-fonts';
import { Footer } from './footer';

describe('Footer', () => {
  let fixture: ComponentFixture<Footer>;

  /** Clock text with the narrow no-break space some systems put before AM/PM normalised. */
  const clock = () =>
    (fixture.nativeElement.querySelector('.clock') as HTMLElement).textContent!.replace(/\s/g, ' ');

  function createAt(isoTime: string): void {
    vi.setSystemTime(new Date(isoTime));
    fixture = TestBed.createComponent(Footer);
    fixture.detectChanges();
  }

  /** The footer height as published to the rest of the page. */
  const publishedHeight = () => document.documentElement.style.getPropertyValue('--foot-h');

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    removeFakeFonts();
    document.documentElement.style.removeProperty('--foot-h');
  });

  it('shows the time in Manila, eight hours ahead of UTC', () => {
    createAt('2026-12-14T00:05:00Z');

    expect(clock()).toBe('8:05 AM');
  });

  it('rolls over midnight in Manila rather than in UTC', () => {
    createAt('2026-12-14T16:30:00Z');

    expect(clock()).toBe('12:30 AM');
  });

  it('keeps the clock up to date', () => {
    createAt('2026-12-14T00:05:50Z');

    vi.advanceTimersByTime(15_000);
    fixture.detectChanges();

    expect(clock()).toBe('8:06 AM');
  });

  it('dates the copyright with the current year', () => {
    createAt('2031-03-01T00:00:00Z');

    expect(fixture.nativeElement.textContent).toContain('© 2031 Christian Canlas');
  });

  it('tells the page how tall it is, so the last screen can leave room for it', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);

    createAt('2026-12-14T00:05:00Z');

    expect(publishedHeight()).toBe('115px');
  });

  it('reports its new height when the window is resized', () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);
    createAt('2026-12-14T00:05:00Z');

    height.mockReturnValue(174);
    window.dispatchEvent(new Event('resize'));

    expect(publishedHeight()).toBe('174px');
  });

  it('reports its height again once the web fonts have loaded and reflowed it', async () => {
    const fontsLoaded = useFakeFonts();
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);
    createAt('2026-12-14T00:05:00Z');

    height.mockReturnValue(121);
    await fontsLoaded();

    expect(publishedHeight()).toBe('121px');
  });

  it('stops the clock once it is removed from the page', () => {
    createAt('2026-12-14T00:05:00Z');
    fixture.destroy();

    // A clock that kept ticking would always have its next update queued.
    vi.advanceTimersByTime(60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
