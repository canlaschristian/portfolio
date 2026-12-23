import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { useMedia } from '../../../testing/fake-media';
import { CALM, tooLow } from '../../shared/media';
import { PageFit } from '../../shared/page-fit';
import type { ParkingPlace } from '../../shared/parking-place';
import { StandIn } from '../../shared/stand-in';
import { ParkedJeepney } from './parked-jeepney';

describe('ParkedJeepney', () => {
  let fixture: ComponentFixture<ParkedJeepney>;
  let el: HTMLElement;

  const picture = () => el.querySelector('img');
  const headlightsOn = () => el.querySelector('.headlights')!.classList.contains('on');

  function open(): void {
    fixture = TestBed.createComponent(ParkedJeepney);
    fixture.detectChanges();
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('switches the headlights on while the jeepney is on its way', () => {
    open();

    expect(headlightsOn()).toBe(true);
    expect(picture()).toBeNull();
  });

  it('puts a picture up when the jeepney takes too long', () => {
    open();

    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(picture()).not.toBeNull();

    picture()!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(picture()!.classList.contains('on')).toBe(true);
    expect(headlightsOn()).toBe(false);
  });

  it('puts the picture where the jeepney is going to stand', () => {
    const place = { wide: true, x: 500, y: 600, scale: 100.9 } as ParkingPlace;
    TestBed.overrideProvider(PageFit, { useValue: { parking: signal(place) } });
    open();

    vi.advanceTimersByTime(5000);
    fixture.detectChanges();

    // It shows the jeepney half as large as it was drawn, and the camera looks at its middle.
    const { style } = picture()!;
    expect(parseFloat(style.width)).toBeCloseTo(1071 / 2);
    expect(parseFloat(style.getPropertyValue('--left'))).toBeCloseTo(500 - 463.4 / 2);
    expect(parseFloat(style.getPropertyValue('--top'))).toBeCloseTo(600 - 310 / 2);
  });

  it('puts none up when the jeepney has arrived in time', () => {
    open();
    document.documentElement.className = 'ready';

    vi.advanceTimersByTime(5000);
    fixture.detectChanges();

    expect(TestBed.inject(StandIn).isWanted()).toBe(false);
    expect(picture()).toBeNull();
  });

  for (const [query, visitor] of [
    [CALM, 'somebody who asked for less motion'],
    [tooLow(document), 'a window that is too low for the ride'],
  ]) {
    it(`shows the picture at once to ${visitor}`, () => {
      useMedia(query);

      open();

      expect(picture()).not.toBeNull();
      expect(headlightsOn()).toBe(false);
    });
  }
});
