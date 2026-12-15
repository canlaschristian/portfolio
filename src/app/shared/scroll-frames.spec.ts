import { TestBed } from '@angular/core/testing';
import { ScrollFrames } from './scroll-frames';

describe('ScrollFrames', () => {
  let frames: ScrollFrames;

  /** Lets the browser paint its next frame. */
  const paint = () => vi.advanceTimersByTime(16);
  const scroll = () => window.dispatchEvent(new Event('scroll'));

  beforeEach(() => {
    vi.useFakeTimers();
    frames = TestBed.inject(ScrollFrames);
  });

  afterEach(() => vi.useRealTimers());

  it('calls a new watcher straight away, so it starts in step with the page', () => {
    const watcher = vi.fn();

    frames.watch(watcher);

    expect(watcher).toHaveBeenCalledTimes(1);
  });

  it('calls it again on the frame after the page scrolls', () => {
    const watcher = vi.fn();
    frames.watch(watcher);

    scroll();
    expect(watcher).toHaveBeenCalledTimes(1);

    paint();
    expect(watcher).toHaveBeenCalledTimes(2);
  });

  it('calls it once per frame, however many scroll events arrive in between', () => {
    const watcher = vi.fn();
    frames.watch(watcher);

    scroll();
    scroll();
    scroll();
    paint();

    expect(watcher).toHaveBeenCalledTimes(2);
  });

  it('follows the window being resized as well', () => {
    const watcher = vi.fn();
    frames.watch(watcher);

    window.dispatchEvent(new Event('resize'));
    paint();

    expect(watcher).toHaveBeenCalledTimes(2);
  });

  it('serves every watcher from the same frame', () => {
    const first = vi.fn();
    const second = vi.fn();
    frames.watch(first);
    frames.watch(second);

    scroll();
    paint();

    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('stops calling a watcher that has been let go', () => {
    const watcher = vi.fn();
    const stop = frames.watch(watcher);

    stop();
    scroll();
    paint();

    expect(watcher).toHaveBeenCalledTimes(1);
  });

  it('stops listening to the page once nobody is watching', () => {
    const stop = frames.watch(vi.fn());

    stop();
    scroll();

    expect(vi.getTimerCount()).toBe(0);
  });
});
