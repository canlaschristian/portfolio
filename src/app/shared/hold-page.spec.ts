import { useMedia } from '../../testing/fake-media';
import { holdPage } from './hold-page';
import { tooLow } from './media';

describe('holdPage', () => {
  const isHeld = () => document.documentElement.classList.contains('loading');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('WebGL2RenderingContext', class {});
  });

  afterEach(() => vi.useRealTimers());

  it('keeps the page where it is while the ride is loading', () => {
    holdPage(tooLow);

    expect(isHeld()).toBe(true);
  });

  it('lets the number on the loading screen set off, right after the first picture', () => {
    const { style } = document.documentElement;
    style.removeProperty('--ahead');

    holdPage(tooLow);
    expect(style.getPropertyValue('--ahead')).toBe('');

    vi.advanceTimersByTime(50);
    expect(style.getPropertyValue('--ahead')).toBe('15');
  });

  it('lets a window go that is too low for the ride', () => {
    useMedia(tooLow(document));

    holdPage(tooLow);

    expect(isHeld()).toBe(false);
  });

  it('lets a window go that turns out to be too low for its large letters', () => {
    const { style } = document.documentElement;
    useMedia('(max-height: 675px)');
    holdPage(tooLow);
    expect(isHeld()).toBe(true); // They have not been measured yet: see `fitGiantWords`.

    style.setProperty('--enlarged', '1.3');
    document.dispatchEvent(new Event('readystatechange'));

    expect(isHeld()).toBe(false);
    style.removeProperty('--enlarged');
  });

  it('lets a browser go that cannot draw the ride', () => {
    vi.unstubAllGlobals();

    holdPage(tooLow);

    expect(isHeld()).toBe(false);
  });

  it('opens the page when nothing new has come for fifteen seconds', () => {
    holdPage(tooLow);

    vi.advanceTimersByTime(14_900);
    expect(isHeld()).toBe(true);

    vi.advanceTimersByTime(100);
    expect(isHeld()).toBe(false);
  });

  it('goes on waiting for as long as the parts of the ride keep coming', () => {
    holdPage(tooLow);

    for (let part = 0; part < 5; part++) {
      vi.advanceTimersByTime(14_000);
      document.dispatchEvent(new Event('partarrived'));
    }
    expect(isHeld()).toBe(true);

    vi.advanceTimersByTime(15_000);
    expect(isHeld()).toBe(false);
  });

  it('does not lose patience with a browser that is too busy with the ride for anything else', () => {
    holdPage(tooLow);
    vi.advanceTimersByTime(50);

    // However long that takes: a timer that has come due in the meantime then runs only once.
    vi.advanceTimersToNextTimer();

    expect(isHeld()).toBe(true);
  });

  it('does not count while nobody looks: in a hidden tab the ride does not load', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get');
    const turn = (state: DocumentVisibilityState) => {
      visibility.mockReturnValue(state);
      document.dispatchEvent(new Event('visibilitychange'));
    };
    visibility.mockReturnValue('hidden');
    holdPage(tooLow);

    for (let visit = 0; visit < 2; visit++) {
      vi.advanceTimersByTime(60_000);
      expect(isHeld()).toBe(true);
      turn('visible');
      vi.advanceTimersByTime(14_000);
      expect(isHeld()).toBe(true);
      turn('hidden');
    }

    turn('visible');
    vi.advanceTimersByTime(15_000);
    expect(isHeld()).toBe(false);
  });

  it('opens the page at once when a script cannot be fetched', () => {
    holdPage(tooLow);

    document.head.appendChild(document.createElement('script')).dispatchEvent(new Event('error'));

    expect(isHeld()).toBe(false);
  });

  it('takes no notice of a picture that cannot be fetched', () => {
    holdPage(tooLow);

    document.body.appendChild(document.createElement('img')).dispatchEvent(new Event('error'));

    expect(isHeld()).toBe(true);
  });

  it('works as a copy, with nothing around it: the prerendered page carries one', () => {
    new Function(`(${holdPage})(${tooLow})`)();

    expect(isHeld()).toBe(true);
  });
});
