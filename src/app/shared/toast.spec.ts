import { TestBed } from '@angular/core/testing';
import { Toast } from './toast';

describe('Toast', () => {
  let toast: Toast;

  beforeEach(() => {
    vi.useFakeTimers();
    toast = TestBed.inject(Toast);
  });

  afterEach(() => vi.useRealTimers());

  it('is hidden and empty until something is shown', () => {
    expect(toast.visible()).toBe(false);
    expect(toast.text()).toBe('');
  });

  it('shows the message', () => {
    toast.show('Copied to clipboard');

    expect(toast.visible()).toBe(true);
    expect(toast.text()).toBe('Copied to clipboard');
  });

  it('hides again after 1.8 seconds', () => {
    toast.show('Copied to clipboard');

    vi.advanceTimersByTime(1799);
    expect(toast.visible()).toBe(true);

    vi.advanceTimersByTime(1);
    expect(toast.visible()).toBe(false);
  });

  it('restarts the countdown when shown again while still visible', () => {
    toast.show('Copied to clipboard');
    vi.advanceTimersByTime(1000);
    toast.show('Copied to clipboard');

    vi.advanceTimersByTime(1000);
    expect(toast.visible()).toBe(true);

    vi.advanceTimersByTime(800);
    expect(toast.visible()).toBe(false);
  });

  it('keeps the message while sliding out, then clears it so a repeat is announced again', () => {
    toast.show('Copied to clipboard');

    vi.advanceTimersByTime(1800 + 499);
    expect(toast.text()).toBe('Copied to clipboard');

    vi.advanceTimersByTime(1);
    expect(toast.text()).toBe('');
  });

  it('does not clear a message that was shown again during the slide-out', () => {
    toast.show('Copied to clipboard');
    vi.advanceTimersByTime(1800 + 200);
    toast.show('Copied again');

    vi.advanceTimersByTime(400);
    expect(toast.text()).toBe('Copied again');
    expect(toast.visible()).toBe(true);
  });
});
