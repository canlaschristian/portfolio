import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Group, PerspectiveCamera } from 'three';
import { App } from '../app';
import { Sounds } from '../shared/sounds';
import { layout } from './layout';
import { findPage } from './page';
import { Toys, play } from './play';
import type { Frame } from './types';

describe('play', () => {
  const sounds = { horn: vi.fn(), bell: vi.fn(), heard: false } as unknown as Sounds;
  const wake = vi.fn();
  let fixture: ComponentFixture<App>;
  let horn: HTMLElement;
  let camera: PerspectiveCamera;
  let toys: Toys;
  let listening: AbortController;

  const press = () => horn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const point = (type: string, clientX: number, target: EventTarget = window) =>
    target.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX, bubbles: true }));
  /** Lets time pass, one frame at a time. */
  const pass = (milliseconds: number) => {
    let now = toys.now(0);
    for (let t = 0; t < milliseconds; t += 16) {
      vi.advanceTimersByTime(16);
      now = toys.now(0.016);
    }
    return now;
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    vi.useFakeTimers();
    vi.advanceTimersByTime(5000);
    vi.mocked(sounds.horn).mockReset();
    Object.assign(layout, { width: 1200, height: 800, tallHeight: 800, scroll: 0 });
    layout.sections = [0, 1, 2, 3, 4, 5].map((i) => ({ top: i * 1600, hold: 800 }));
    const page = findPage(document);
    horn = page.horn;
    camera = new PerspectiveCamera(30, 1200 / 800);
    listening = new AbortController();
    toys = play(page, camera, new Group(), sounds, wake, listening.signal);
  });

  afterEach(() => {
    listening.abort();
    vi.useRealTimers();
  });

  it('beeps twice, a short one and a long one, and is quiet again', () => {
    press();

    expect(sounds.horn).toHaveBeenCalledOnce();
    expect(toys.now(0).beep).toBe(1);
    expect(pass(144).beep).toBe(0);
    expect(pass(96).beep).toBe(1);
    expect(pass(1000).beep).toBe(0);
  });

  it('does not beep faster than a horn can', () => {
    press();
    pass(300);
    press();
    expect(sounds.horn).toHaveBeenCalledOnce();

    pass(600);
    press();
    expect(sounds.horn).toHaveBeenCalledTimes(2);
  });

  it('turns the jeepney when it is dragged, and lets it swing back, without a beep', () => {
    point('pointerdown', 500, horn);
    point('pointermove', 700);
    expect(pass(800).turn).toBeCloseTo((200 / 900) * 110, 0);

    point('pointerup', 700);
    press();
    expect(sounds.horn).not.toHaveBeenCalled();
    expect(pass(3000).turn).toBe(0);
  });

  it('turns only so far', () => {
    point('pointerdown', 0, horn);
    point('pointermove', 5000);

    expect(pass(2000).turn).toBeLessThanOrEqual(42);
  });

  it('counts a drag of a few pixels as a press', () => {
    point('pointerdown', 500, horn);
    point('pointermove', 505);
    point('pointerup', 505);
    press();

    expect(sounds.horn).toHaveBeenCalledOnce();
  });

  it('lets the bell ring on for a moment after the cord was pulled', () => {
    toys.ring();

    expect(toys.now(0).ring).toBe(1);
    expect(pass(1500).ring).toBe(0);
  });

  it('is over when the ride ends', () => {
    listening.abort();

    press();

    expect(sounds.horn).not.toHaveBeenCalled();
  });

  describe('the button of the horn', () => {
    const onFirstScreen = { x0: 0 } as Frame;
    const standBack = (metres: number) => {
      camera.position.z = metres;
      camera.updateMatrixWorld();
    };
    const width = () => parseFloat(horn.style.width);
    const labelStart = () =>
      parseFloat(horn.style.left) + parseFloat(horn.style.getPropertyValue('--label-x'));

    it('lies over the jeepney, also after the text has made another place for it', () => {
      standBack(16);
      toys.placeHorn(onFirstScreen);
      const before = width();
      expect(before).toBeGreaterThan(300);

      standBack(32);
      toys.placeHorn(onFirstScreen);
      expect(width()).toBe(before); // The camera only sways a little with the pointer.

      toys.lay();
      toys.placeHorn(onFirstScreen);
      expect(width()).toBeLessThan(before * 0.6);
    });

    it('waits with that until the jeepney is on the screen', () => {
      standBack(16);
      toys.placeHorn({ x0: 0.5 } as Frame);
      expect(horn.classList).not.toContain('set');

      toys.placeHorn(onFirstScreen);
      expect(horn.classList).toContain('set');
    });

    it('keeps the whole label on the screen, however large the letters are', () => {
      const label = horn.querySelector('span')!;
      const labelWidth = vi.spyOn(label, 'offsetWidth', 'get').mockReturnValue(85);
      standBack(8.5);
      toys.placeHorn(onFirstScreen);
      expect(labelStart()).toBeLessThan(1200 - 85); // At the mouth of the horn, where it belongs.

      labelWidth.mockReturnValue(300);
      toys.lay();
      toys.placeHorn(onFirstScreen);
      expect(labelStart()).toBeCloseTo(1200 - 300);
    });

    it('keeps the label clear of the text on its right', () => {
      vi.spyOn(horn.querySelector('span')!, 'offsetWidth', 'get').mockReturnValue(85);
      const text = document.querySelector('#top .copy')!;
      vi.spyOn(text, 'getBoundingClientRect').mockReturnValue(new DOMRect(1100, 300, 90, 400));
      standBack(8.5);

      toys.placeHorn(onFirstScreen);

      expect(labelStart()).toBeCloseTo(1100 - 85);
    });
  });
});
