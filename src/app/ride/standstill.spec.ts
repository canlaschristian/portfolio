import { watchForStandstill } from './standstill';

describe('watchForStandstill', () => {
  let scrolled: number;
  let isHeld: boolean;
  let watching: AbortController;
  let standstill: () => Promise<void>;

  /** Puts so many fingers on the screen, or lifts them. */
  const touch = (type: 'touchstart' | 'touchmove' | 'touchend', fingers: number) =>
    dispatchEvent(Object.assign(new Event(type), { touches: Array(fingers).fill({}) }));

  /** Waits for the standstill from now on. Says after some milliseconds whether it has come. */
  function wait(): (milliseconds: number) => Promise<boolean> {
    let isThere = false;
    void standstill().then(() => (isThere = true));
    return async (milliseconds) => {
      await vi.advanceTimersByTimeAsync(milliseconds);
      return isThere;
    };
  }

  beforeEach(() => {
    vi.useFakeTimers();
    scrolled = 0;
    isHeld = false;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrolled);
    watching = new AbortController();
    standstill = watchForStandstill(() => isHeld, watching.signal);
  });

  afterEach(() => {
    watching.abort();
    vi.useRealTimers();
  });

  it('is there at once at the top of a page that nobody has touched', async () => {
    expect(await wait()(0)).toBe(true);
  });

  it('comes when the page has stopped moving', async () => {
    scrolled = 500;
    const hasCome = wait();
    for (let i = 0; i < 20; i++) {
      scrolled += 30;
      expect(await hasCome(80)).toBe(false);
    }

    expect(await hasCome(800)).toBe(true);
  });

  it('does not come while a finger is on the screen, even if that rests', async () => {
    touch('touchstart', 1);
    const hasCome = wait();
    expect(await hasCome(5000)).toBe(false);

    touch('touchend', 0);

    expect(await hasCome(800)).toBe(true);
  });

  it('notices a finger that was there before the watching began, as soon as it moves', async () => {
    touch('touchmove', 1);
    const hasCome = wait();

    expect(await hasCome(5000)).toBe(false);
  });

  it('comes between two quick swipes on a page that cannot be scrolled yet', async () => {
    isHeld = true;
    touch('touchstart', 1);
    const hasCome = wait();
    expect(await hasCome(1000)).toBe(false);

    touch('touchend', 0);

    expect(await hasCome(160)).toBe(true);
  });

  it('is not waited for any longer when the ride is called off', async () => {
    touch('touchstart', 1);
    const hasCome = wait();
    await hasCome(200);

    watching.abort();

    expect(await hasCome(80)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('waits for the swipe to end that has only just begun at the top', async () => {
    touch('touchstart', 1);
    touch('touchend', 0);
    const hasCome = wait();
    for (let i = 0; i < 10; i++) {
      scrolled += 60;
      expect(await hasCome(80)).toBe(false);
    }

    expect(await hasCome(800)).toBe(true);
  });
});
