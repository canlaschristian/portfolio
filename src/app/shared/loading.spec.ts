import { TestBed } from '@angular/core/testing';
import { Loading } from './loading';

describe('Loading', () => {
  let loading: Loading;

  const page = document.documentElement;
  const after = (milliseconds: number) => vi.advanceTimersByTimeAsync(milliseconds);

  beforeEach(() => {
    vi.useFakeTimers();
    page.className = 'flat loading';
    loading = TestBed.inject(Loading);
  });

  afterEach(() => vi.useRealTimers());

  it('goes on for as long as the page is held', () => {
    expect(loading.isGoingOn()).toBe(true);

    loading.end();

    expect(loading.isGoingOn()).toBe(false);
  });

  it('lets go of the page and changes nothing else on it', () => {
    loading.end();

    expect(page.className).toBe('flat');
  });

  it('tells the page of every part, which then goes on waiting: see `holdPage`', () => {
    const heard = vi.fn();
    document.addEventListener('partarrived', heard);

    loading.partArrived();
    loading.partArrived();

    expect(heard).toHaveBeenCalledTimes(2);
    document.removeEventListener('partarrived', heard);
  });

  it('takes one passenger on board for every part of the ride, one after the other', async () => {
    loading.partArrived();
    loading.partArrived();

    await after(100);
    expect(loading.onBoard()).toBe(0); // First they are seen waiting.

    await after(60);
    expect(loading.onBoard()).toBe(1);

    await after(110);
    expect(loading.onBoard()).toBe(2);
  });

  it('waits until the last of them is seated, and a moment longer: everybody is on board', async () => {
    const seated = vi.fn();
    loading.partArrived();
    loading.partArrived();
    void loading.everybodySeated().then(seated);
    await after(250);
    expect(loading.onBoard()).toBe(2);

    await after(280); // It takes a passenger 250 to sit down: see `boarding.css`.
    expect(seated).not.toHaveBeenCalled();

    await after(40);
    expect(seated).toHaveBeenCalled();
  });

  it('does not hold up anybody for long who has the whole ride already', async () => {
    const seated = vi.fn();
    for (let part = 0; part < 5; part++) {
      loading.partArrived();
    }
    void loading.everybodySeated().then(seated);

    await after(900);

    expect(loading.onBoard()).toBe(5);
    expect(seated).toHaveBeenCalled();
  });

  it('keeps nobody waiting for them once the page has been let go', async () => {
    const seated = vi.fn();
    loading.partArrived();
    loading.end();

    void loading.everybodySeated().then(seated);
    await after(0);

    expect(seated).toHaveBeenCalled();
  });

  it('tells when it is over, whoever has let go of the page', async () => {
    const over = vi.fn();
    void loading.whenOver().then(over);
    page.classList.add('somethingElse');
    await after(1000);
    expect(over).not.toHaveBeenCalled();

    page.classList.remove('loading'); // As `holdPage` does when it takes too long.
    await after(0);

    expect(over).toHaveBeenCalled();
  });

  it('is over at once where the page does not wait', async () => {
    const over = vi.fn();
    page.className = 'flat';

    void loading.whenOver().then(over);
    await after(0);

    expect(over).toHaveBeenCalled();
  });
});
