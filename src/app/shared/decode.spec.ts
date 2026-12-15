import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { intersect } from '../../testing/fake-intersection-observer';
import { Decode, scramble } from './decode';
import { REDUCED_MOTION } from './media';

describe('scramble', () => {
  /** Always picks the first glyph and the digit 0. */
  const first = () => 0;

  it('starts out as symbols of the same length', () => {
    expect(scramble('Stack', 0, false, first)).toBe('<<<<<');
  });

  it('settles from the left as it progresses', () => {
    expect(scramble('Stack', 0.4, false, first)).toBe('St<<<');
  });

  it('is the text itself once it has finished', () => {
    expect(scramble('Stack', 1, false, first)).toBe('Stack');
  });

  it('keeps digits as digits, and spaces and dashes where they are', () => {
    expect(scramble('01 — About', 0, false, first)).toBe('00 — <<<<<');
  });

  it('can leave everything but the digits alone', () => {
    expect(scramble('3+', 0, true, first)).toBe('0+');
  });
});

@Component({
  imports: [Decode],
  template: `<span id="label" appDecode="05 — Stack"></span>`,
})
class Host {}

describe('Decode', () => {
  let fixture: ComponentFixture<Host>;

  const label = () => fixture.nativeElement.querySelector('#label') as HTMLElement;
  const spoken = () => label().querySelector('.sr-only')!;
  const shown = () => label().querySelector('[aria-hidden="true"]')!;

  function create(reducedMotion = false): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: reducedMotion }],
    });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  }

  /** Lets `ms` of time pass, painting a frame every 16 ms. */
  function wait(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the plain text before it scrolls into view', () => {
    create();

    expect(shown().textContent).toBe('05 — Stack');
  });

  it('scrambles when it scrolls into view', () => {
    create();

    intersect(label());
    wait(100);

    expect(shown().textContent).not.toBe('05 — Stack');
    expect(shown().textContent).toHaveLength('05 — Stack'.length);
  });

  it('settles on the text', () => {
    create();

    intersect(label());
    wait(1000);

    expect(shown().textContent).toBe('05 — Stack');
  });

  it('reads out the real text throughout, never the scramble', () => {
    create();

    intersect(label());
    wait(100);

    expect(spoken().textContent).toBe('05 — Stack');
  });

  it('stays still for visitors who prefer reduced motion', () => {
    create(true);

    intersect(label());
    wait(100);

    expect(shown().textContent).toBe('05 — Stack');
  });

  it('stops when it is removed from the page', () => {
    create();
    intersect(label());
    wait(100);

    fixture.destroy();

    expect(vi.getTimerCount()).toBe(0);
  });
});
