import { TestBed } from '@angular/core/testing';
import { App } from '../app';
import type { Journey } from '../shared/journey';
import { Loading } from '../shared/loading';
import { useMedia } from '../../testing/fake-media';
import type { Engine } from './engine';
import { layout } from './layout';
import { type Page, findPage } from './page';
import { takeOver } from './take-over';

describe('takeOver', () => {
  const root = document.documentElement;
  let page: Page;
  let loading: Loading;
  let engine: Engine;
  let listening: AbortController;
  /** What was done, in this order. */
  let done: string[];
  /** A finger is on the screen until this is called. */
  let liftFinger: () => void;

  const after = (milliseconds: number) => vi.advanceTimersByTimeAsync(milliseconds);
  const isOpen = () => !root.classList.contains('loading');
  const sections = () => [page.menu, ...page.sections];

  function start(): Promise<boolean> {
    const journey = {
      board: () => done.push('board'),
      bring: () => done.push('bring'),
      note: vi.fn(),
    } as unknown as Journey;
    const finger = new Promise<void>((resolve) => (liftFinger = resolve));
    return takeOver(page, engine, { journey, loading }, () => finger, listening.signal);
  }

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    page = findPage(document);
    root.className = 'flat loading';
    loading = TestBed.inject(Loading);
    listening = new AbortController();
    done = [];
    engine = {
      measure: () => done.push('measure'),
      appear: () => {
        done.push(isOpen() ? 'appear' : 'appear, behind the loading screen');
        root.classList.add('ready');
      },
      start: () => done.push(isOpen() ? 'start' : 'start, too early'),
      wake: vi.fn(),
      draw: vi.fn(),
    } as unknown as Engine;
    Object.assign(layout, { width: 0, tallHeight: 0 });
  });

  afterEach(() => {
    listening.abort();
    vi.useRealTimers();
    root.className = '';
  });

  it('draws the first picture behind the loading screen, then opens the page', async () => {
    void start();
    liftFinger();
    await after(1000);

    expect(done).toEqual([
      'board',
      'measure',
      'bring',
      'appear, behind the loading screen',
      'start',
    ]);
  });

  it('waits for the passengers, and for a finger that is on the screen', async () => {
    loading.partArrived();
    void start();
    await after(5000);
    expect(isOpen()).toBe(false);

    liftFinger();
    await after(1000);
    expect(isOpen()).toBe(true);
    expect(done.at(-1)).toBe('start');
  });

  it('keeps the Tab key away from the page until it is open', async () => {
    void start();
    await after(1000);
    expect(sections().every(({ inert }) => inert)).toBe(true);

    liftFinger();
    await after(1000);
    expect(sections().some(({ inert }) => inert)).toBe(false);
  });

  it('does not touch a page that is open already before it stands still', async () => {
    root.className = 'flat';
    void start();
    await after(5000);
    expect(done).toEqual([]);

    liftFinger();
    await after(1000);
    expect(done).toEqual(['board', 'measure', 'bring', 'appear', 'start']);
  });

  it('opens the plain page where the window is too low', async () => {
    useMedia('(max-height: 519px)');

    void start();
    liftFinger();
    await after(1000);

    expect(done).toEqual(['board', 'measure', 'start']);
    expect(isOpen()).toBe(true);
  });

  it('does nothing any more when the ride has ended meanwhile', async () => {
    const started = start();
    await after(1000);
    listening.abort();
    liftFinger();
    await after(1000);

    expect(await started).toBe(false);
    expect(done).not.toContain('start');
  });
});
