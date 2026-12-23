import type { Mock } from 'vitest';
import { Loop, LoopTasks } from './loop';

describe('Loop', () => {
  /** What the browser has been asked to call, with the numbers of the requests. */
  let waiting: Map<number, FrameRequestCallback>;
  let now: number;
  let isNeeded: boolean;
  let begin: Mock<LoopTasks['begin']>;
  let draw: Mock<LoopTasks['draw']>;
  let loop: Loop;

  /** Lets the browser show some frames, and says how often the loop has drawn in each. */
  function show(frames: number): number[] {
    return Array.from({ length: frames }, () => {
      now += 16;
      const before = draw.mock.calls.length;
      const due = [...waiting.values()];
      waiting.clear();
      due.forEach((callback) => callback(now));
      return draw.mock.calls.length - before;
    });
  }

  beforeEach(() => {
    waiting = new Map();
    now = 1000;
    let requests = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      waiting.set(++requests, callback);
      return requests;
    });
    vi.stubGlobal('cancelAnimationFrame', (request: number) => waiting.delete(request));
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    isNeeded = true;
    begin = vi.fn<LoopTasks['begin']>();
    draw = vi.fn<LoopTasks['draw']>(() => false);
    loop = new Loop({ isNeeded: () => isNeeded, begin, draw });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('draws for a while after it was woken, and then rests', () => {
    loop.start();
    loop.wake(50);

    expect(show(6)).toEqual([1, 1, 1, 1, 0, 0]);
  });

  it('goes on for as long as something is moving', () => {
    draw.mockReturnValue(true);
    loop.start();
    loop.wake(10);
    expect(show(20)).toEqual(Array(20).fill(1));

    draw.mockReturnValue(false);
    expect(show(3)).toEqual([1, 0, 0]);
  });

  it('draws once per frame, even when it is woken again while it draws', () => {
    draw.mockImplementation(() => {
      loop.wake(100);
      return false;
    });
    loop.start();
    loop.wake();

    expect(show(20)).toEqual(Array(20).fill(1));
  });

  it('waits until it is started, and draws at once if it was woken before', () => {
    loop.wake(500);
    expect(show(3)).toEqual([0, 0, 0]);

    loop.start();
    loop.wake(0);
    expect(show(3)).toEqual([1, 1, 1]);
  });

  it('draws nothing where there is nothing to draw, and nothing after it was stopped', () => {
    isNeeded = false;
    loop.start();
    loop.wake();
    expect(show(2)).toEqual([0, 0]);

    isNeeded = true;
    loop.wake();
    loop.stop();
    loop.wake();
    expect(show(2)).toEqual([0, 0]);
  });

  it('says how long ago the last frame was, and when it begins after a rest', () => {
    loop.start();
    loop.wake(20);
    show(4);
    now += 5000;
    loop.wake(20);
    show(1);

    const gaps = draw.mock.calls.map(([, gap]) => gap);
    expect(gaps).toEqual([16, 16, 5000 + 3 * 16]);
    expect(begin).toHaveBeenCalledTimes(2);
  });
});
