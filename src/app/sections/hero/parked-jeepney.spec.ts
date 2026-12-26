import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PageFit } from '../../shared/page-fit';
import type { ParkingPlace } from '../../shared/parking-place';
import { StandIn } from '../../shared/stand-in';
import { ParkedJeepney } from './parked-jeepney';

describe('ParkedJeepney', () => {
  let fixture: ComponentFixture<ParkedJeepney>;
  let el: HTMLElement;

  const page = document.documentElement;
  const picture = () => el.querySelector('img');

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ParkedJeepney);
    await fixture.whenStable();
    el = fixture.nativeElement;
  }

  /** The page stops waiting for the ride. */
  async function letGo(classes: string): Promise<void> {
    page.className = classes;
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  beforeEach(() => (page.className = 'flat loading'));

  it('leaves its place to the passengers while the ride is loading', async () => {
    await open();

    expect(picture()).toBeNull();
  });

  it('puts a picture up when the ride takes too long', async () => {
    await open();

    await letGo('flat');
    expect(picture()).not.toBeNull();

    picture()!.dispatchEvent(new Event('load'));
    await fixture.whenStable();
    expect(picture()!.classList.contains('on')).toBe(true);
  });

  it('puts the picture where the jeepney is going to stand', async () => {
    const place = { wide: true, x: 500, y: 600, scale: 99.2 } as ParkingPlace;
    TestBed.overrideProvider(PageFit, { useValue: { parking: signal(place) } });
    await open();

    await letGo('flat');

    // It shows the jeepney half as large as it was drawn, and the camera looks at its middle.
    const { style } = picture()!;
    expect(parseFloat(style.width)).toBeCloseTo(1052 / 2);
    expect(parseFloat(style.getPropertyValue('--left'))).toBeCloseTo(500 - 455.3 / 2);
    expect(parseFloat(style.getPropertyValue('--top'))).toBeCloseTo(600 - 304.4 / 2);
  });

  it('puts none up when the jeepney has arrived in time', async () => {
    await open();

    await letGo('ready');

    expect(TestBed.inject(StandIn).isWanted()).toBe(false);
    expect(picture()).toBeNull();
  });

  it('puts it up at once where there is no ride to wait for', async () => {
    page.className = 'flat';

    await open();

    expect(picture()).not.toBeNull();
  });
});
