import { useMedia } from '../../testing/fake-media';
import { CALM } from '../shared/media';
import { layout } from './layout';
import type { Page } from './page';
import { Visitor, watchVisitor } from './visitor';

describe('watchVisitor', () => {
  let email: HTMLElement;
  let wake: ReturnType<typeof vi.fn<(milliseconds?: number) => void>>;
  let listening: AbortController;
  let visitor: Visitor;

  const point = (clientX: number, clientY: number, pointerType = 'mouse') =>
    window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, pointerType }));

  beforeEach(() => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 500);
    email = document.createElement('a');
    wake = vi.fn<(milliseconds?: number) => void>();
    listening = new AbortController();
    visitor = watchVisitor({ brakes: [email] } as unknown as Page, wake, listening.signal);
  });

  afterEach(() => listening.abort());

  it('follows the mouse, but softly', () => {
    point(1000, 0);
    visitor.follow(0.016);
    expect(visitor.x).toBeGreaterThan(0);
    expect(visitor.x).toBeLessThan(0.2);

    visitor.follow(10);
    expect(visitor.x).toBeCloseTo(1);
    expect(visitor.y).toBeCloseTo(-1);
    expect(wake).toHaveBeenCalled();
  });

  it('knows where the mouse is even while the page has not been measured, as in a low window', () => {
    Object.assign(layout, { width: 0, height: 0 });

    point(750, 250);
    visitor.follow(10);

    expect(visitor.x).toBeCloseTo(0.5);
    expect(visitor.y).toBeCloseTo(0);
  });

  it('does not follow a finger, which is there to scroll', () => {
    point(1000, 0, 'touch');
    visitor.follow(10);

    expect(visitor.x).toBe(0);
  });

  it('keeps still for visitors who want less motion', () => {
    useMedia(CALM);

    point(1000, 0);
    visitor.follow(10);

    expect(visitor.x).toBe(0);
  });

  it('brakes while the pointer or the focus is on "Email me"', () => {
    for (const [on, off] of [
      ['pointerenter', 'pointerleave'],
      ['focus', 'blur'],
    ]) {
      email.dispatchEvent(new Event(on));
      expect(visitor.brake).toBe(1);
      email.dispatchEvent(new Event(off));
      expect(visitor.brake).toBe(0);
    }
  });

  it('is over when the ride ends', () => {
    listening.abort();

    point(1000, 0);
    visitor.follow(10);

    expect(visitor.x).toBe(0);
  });
});
