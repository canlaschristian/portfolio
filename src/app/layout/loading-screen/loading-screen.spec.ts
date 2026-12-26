import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Loading } from '../../shared/loading';
import { LoadingScreen } from './loading-screen';

describe('LoadingScreen', () => {
  let fixture: ComponentFixture<LoadingScreen>;
  let screen: HTMLElement;
  let loading: Loading;

  const seated = () => screen.querySelectorAll('.passenger.in').length;
  const percent = () => screen.getAttribute('aria-valuenow');

  async function pass(milliseconds: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(milliseconds);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.useFakeTimers();
    document.documentElement.className = 'flat loading';
    loading = TestBed.inject(Loading);
    fixture = TestBed.createComponent(LoadingScreen);
    screen = fixture.nativeElement;
    await pass(0);
  });

  afterEach(() => vi.useRealTimers());

  it('says in large letters what is going on', () => {
    expect(screen.querySelector('svg.headline')!.textContent!.trim()).toBe('Loading');
  });

  it('tells a screen reader the same, and how far it is', () => {
    expect(screen.getAttribute('role')).toBe('progressbar');
    expect(screen.getAttribute('aria-label')).toBe('Loading');
    expect(percent()).toBe('0');
  });

  it('does not tell it twice: what there is to see is hidden from a screen reader', () => {
    expect([...screen.children].map((part) => part.ariaHidden)).toEqual(['true']);
  });

  it('keeps its parts where the live jeepney is, also when the page is scrolled away', () => {
    document.documentElement.className = 'ready opening';

    for (const part of ['app-boarding', '.road', '.message']) {
      expect(getComputedStyle(screen.querySelector(part)!).position).toBe('fixed');
    }
  });

  it('shows no half jeepney when the page arrives in pieces: nothing, or all of it', () => {
    const message = screen.querySelector('.message')!;
    const number = screen.querySelector('.percent')!;
    const parts = () =>
      [...screen.querySelector('.screen')!.children].map(
        (part) => getComputedStyle(part).visibility,
      );
    screen.style.visibility = 'visible';

    number.remove(); // It comes last.
    expect(parts()).toEqual(['hidden', 'hidden', 'hidden']);

    message.append(number);
    expect(parts()).toEqual(['visible', 'visible', 'visible']);
  });

  it('goes up by a fifth for every part of the ride, and a passenger gets in', async () => {
    loading.partArrived();
    await pass(1000);
    expect(percent()).toBe('20');
    expect(seated()).toBe(1);

    loading.partArrived();
    await pass(1000);
    expect(percent()).toBe('40');
    expect(seated()).toBe(2);
  });

  it('is at a hundred when everybody is in', async () => {
    for (let part = 0; part < 5; part++) {
      loading.partArrived();
    }
    await pass(3000);

    expect(percent()).toBe('100');
    expect(seated()).toBe(5);
    expect(screen.classList.contains('full')).toBe(true);
  });
});
