import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FakeCanvasContext, useFakeCanvas } from '../../../testing/fake-canvas';
import { REDUCED_MOTION } from '../../shared/media';
import { DotGrid, gridPoints } from './dot-grid';

describe('gridPoints', () => {
  it('lays dots out row by row, half a gap in from the edges', () => {
    expect(gridPoints(52, 52, 26)).toEqual([13, 13, 39, 13, 13, 39, 39, 39]);
  });

  it('leaves out dots whose centre would fall outside the area', () => {
    expect(gridPoints(40, 20, 26)).toEqual([13, 13, 39, 13]);
  });

  it('has no dots for an area with no size', () => {
    expect(gridPoints(0, 0, 26)).toEqual([]);
  });
});

@Component({
  imports: [DotGrid],
  template: `<div class="area"><canvas appDotGrid [running]="running()"></canvas></div>`,
})
class Host {
  readonly running = signal(true);
}

describe('DotGrid', () => {
  let fixture: ComponentFixture<Host>;
  let context: FakeCanvasContext;
  /** Size jsdom reports for every element; it has no layout of its own. */
  let size: { width: number; height: number };

  const canvas = () => fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
  const area = () => fixture.nativeElement.querySelector('.area') as HTMLElement;

  function create(reducedMotion = false): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: reducedMotion }],
    });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  }

  /** Lets `ms` of time pass. The browser paints a frame every 16 ms. */
  function wait(ms: number): void {
    vi.advanceTimersByTime(ms);
  }

  function setRunning(running: boolean): void {
    fixture.componentInstance.running.set(running);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    context = useFakeCanvas();
    size = { width: 520, height: 300 };
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => size.width);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => size.height);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('covers the area around it', () => {
    create();

    expect(canvas().style.width).toBe('520px');
    expect(canvas().style.height).toBe('300px');
    expect(canvas().width).toBe(520);
    expect(canvas().height).toBe(300);
  });

  it.each([
    [1.5, 780, 450],
    [3, 1040, 600],
  ])('draws at the density of a %sx screen, up to double', (density, width, height) => {
    vi.stubGlobal('devicePixelRatio', density);

    create();

    expect(canvas().width).toBe(width);
    expect(canvas().height).toBe(height);
    expect(canvas().style.width).toBe('520px');
  });

  it('measures again once the window has stopped resizing for 150 ms', () => {
    create();
    size = { width: 800, height: 400 };
    window.dispatchEvent(new Event('resize'));

    wait(149);
    expect(canvas().style.width).toBe('520px');

    wait(1);
    expect(canvas().style.width).toBe('800px');
    expect(canvas().width).toBe(800);
  });

  it('draws a new frame every time the browser paints', () => {
    create();

    wait(160);

    expect(context.frames).toBe(10);
  });

  it('stops drawing while it is not running', () => {
    create();
    wait(160);
    setRunning(false);
    wait(16); // lets a frame that was already queued finish
    const drawn = context.frames;

    wait(1000);

    expect(context.frames).toBe(drawn);
  });

  it('carries on drawing when it runs again', () => {
    create();
    setRunning(false);
    wait(1000);
    const drawn = context.frames;

    setRunning(true);
    wait(160);

    expect(context.frames).toBe(drawn + 10);
  });

  it('lights up the dots around the pointer', () => {
    create();
    wait(160);
    expect(context.lit).toBe(0);

    area().dispatchEvent(new PointerEvent('pointermove', { clientX: 260, clientY: 150 }));
    wait(160);

    expect(context.lit).toBeGreaterThan(0);
  });

  it('lets the glow fade once the pointer has left', () => {
    create();
    area().dispatchEvent(new PointerEvent('pointermove', { clientX: 260, clientY: 150 }));
    wait(160);

    area().dispatchEvent(new PointerEvent('pointerleave'));
    wait(3000);

    expect(context.lit).toBe(0);
  });

  it('sends one ring across the grid as the page arrives', () => {
    create();

    wait(699);
    expect(context.lit).toBe(0);

    wait(160);
    expect(context.lit).toBeGreaterThan(0);
  });

  it('sends a ripple out from a click, which dies away after 1.7 seconds', () => {
    create();
    wait(2500); // the ring that greets the visitor has passed

    area().dispatchEvent(new PointerEvent('pointerdown', { clientX: 260, clientY: 150 }));
    wait(160);
    expect(context.lit).toBeGreaterThan(0);

    wait(1700);
    expect(context.lit).toBe(0);
  });

  it('rests as plain dots when it stops, with no glow left behind', () => {
    create();
    area().dispatchEvent(new PointerEvent('pointermove', { clientX: 260, clientY: 150 }));
    wait(160);
    expect(context.lit).toBeGreaterThan(0);

    setRunning(false);

    expect(context.lit).toBe(0);
  });

  it('skips the greeting ring while it is not running', () => {
    create();
    setRunning(false);

    wait(700);
    setRunning(true);
    wait(160);

    expect(context.lit).toBe(0);
  });

  it('draws one still frame for visitors who prefer reduced motion', () => {
    create(true);

    wait(1000);

    expect(context.frames).toBe(1);
  });

  it('redraws the still frame at the new size after a resize', () => {
    create(true);
    size = { width: 800, height: 400 };
    window.dispatchEvent(new Event('resize'));

    wait(150);

    expect(canvas().style.width).toBe('800px');
    expect(context.frames).toBe(2);
  });

  it('stops drawing once it is removed from the page', () => {
    create();
    wait(160);
    fixture.destroy();
    const drawn = context.frames;

    wait(1000);

    expect(context.frames).toBe(drawn);
    expect(vi.getTimerCount()).toBe(0);
  });
});
