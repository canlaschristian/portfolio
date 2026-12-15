import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FINE_POINTER, REDUCED_MOTION } from './media';
import { Motion } from './motion';
import { Magnet, Spotlight } from './pointer';

@Component({
  imports: [Magnet, Spotlight],
  template: `
    <article appSpotlight>card</article>
    <a appMagnet href="#contact">button</a>
  `,
})
class Host {}

describe('pointer effects', () => {
  let fixture: ComponentFixture<Host>;

  const card = () => fixture.nativeElement.querySelector('article') as HTMLElement;
  const button = () => fixture.nativeElement.querySelector('a') as HTMLElement;

  async function create(finePointer = true): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        { provide: FINE_POINTER, useValue: finePointer },
        { provide: REDUCED_MOTION, useValue: false },
      ],
    });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    // jsdom has no layout: every element sits at 100,200 and is 300 wide and 80 high.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 200, 300, 80),
    );
  }

  function move(element: HTMLElement, clientX: number, clientY: number): void {
    element.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, bubbles: true }));
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove('motion-off');
  });

  describe('Spotlight', () => {
    it('marks the card so the stylesheet can draw the light', async () => {
      await create();

      expect(card().classList.contains('spot')).toBe(true);
    });

    it('tells the stylesheet where the pointer is inside the card', async () => {
      await create();

      move(card(), 160, 230);

      expect(card().style.getPropertyValue('--mx')).toBe('60px');
      expect(card().style.getPropertyValue('--my')).toBe('30px');
    });

    it('does nothing on touch screens, which have no pointer to follow', async () => {
      await create(false);

      move(card(), 160, 230);

      expect(card().style.getPropertyValue('--mx')).toBe('');
    });
  });

  describe('Magnet', () => {
    it('leans the button towards the pointer', async () => {
      await create();

      // 50px right of and 10px below the centre of the button (250, 240).
      move(button(), 300, 250);

      expect(button().style.transform).toBe('translate(8px, 0.8px)');
    });

    it('lets the button settle back when the pointer leaves', async () => {
      await create();
      move(button(), 300, 250);

      button().dispatchEvent(new PointerEvent('pointerleave'));

      expect(button().style.transform).toBe('');
    });

    it('holds still while the visitor has paused motion', async () => {
      await create();
      TestBed.inject(Motion).toggle();

      move(button(), 300, 250);

      expect(button().style.transform).toBe('');
    });

    it('does nothing on touch screens', async () => {
      await create(false);

      move(button(), 300, 250);

      expect(button().style.transform).toBe('');
    });
  });
});
