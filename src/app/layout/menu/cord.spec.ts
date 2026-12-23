import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Journey } from '../../shared/journey';
import { Sounds } from '../../shared/sounds';
import { Cord } from './cord';

@Component({ imports: [Cord], template: `<a appCord href="#contact">Contact</a>` })
class Page {}

describe('Cord', () => {
  const sounds = { bell: vi.fn(), horn: vi.fn(), heard: false };
  const journey = { stopHere: vi.fn() };
  let fixture: ComponentFixture<Page>;
  let link: HTMLAnchorElement;
  let rope: HTMLElement;

  /** Pulls the rope down by some pixels and lets go. */
  function pull(pixels: number): void {
    const at = (clientY: number) => ({ pointerId: 1, bubbles: true, clientY });
    rope.dispatchEvent(new PointerEvent('pointerdown', at(60)));
    rope.dispatchEvent(new PointerEvent('pointermove', at(60 + pixels)));
    rope.dispatchEvent(new PointerEvent('pointerup', at(60 + pixels)));
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    sounds.bell.mockReset();
    sounds.heard = false;
    journey.stopHere.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: Sounds, useValue: sounds },
        { provide: Journey, useValue: journey },
      ],
    });
    fixture = TestBed.createComponent(Page);
    fixture.detectChanges();
    link = fixture.nativeElement.querySelector('a');
    rope = fixture.nativeElement.querySelector('.rope');
    rope.setPointerCapture = vi.fn();
    vi.advanceTimersByTime(1000);
  });

  afterEach(() => vi.useRealTimers());

  it('rings the bell and stops the jeepney when it is pulled', () => {
    const followed = vi.fn();
    link.addEventListener('click', followed);

    pull(40);
    vi.advanceTimersByTime(50);

    expect(followed).toHaveBeenCalledOnce();
    expect(sounds.bell).toHaveBeenCalledOnce();
    expect(journey.stopHere).toHaveBeenCalledOnce();
  });

  it('does nothing when it is only touched', () => {
    pull(5);
    vi.advanceTimersByTime(50);

    expect(journey.stopHere).not.toHaveBeenCalled();
  });

  it('follows the pointer, but not for ever', () => {
    rope.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientY: 0 }));
    rope.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 20 }));
    fixture.detectChanges();
    expect(rope.style.getPropertyValue('--pull')).toBe('16px');

    rope.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 900 }));
    fixture.detectChanges();
    expect(rope.style.getPropertyValue('--pull')).toBe('70px');
  });

  it('is a silent link for somebody who only presses its text', () => {
    link.click();

    expect(journey.stopHere).toHaveBeenCalledOnce();
    expect(sounds.bell).not.toHaveBeenCalled();
  });

  it('stays still when the link opens in a new tab', () => {
    sounds.heard = true;

    link.dispatchEvent(new MouseEvent('click', { ctrlKey: true, cancelable: true }));

    expect(journey.stopHere).not.toHaveBeenCalled();
    expect(sounds.bell).not.toHaveBeenCalled();
  });

  it('rings for that one too once the visitor has asked for a sound', () => {
    sounds.heard = true;

    link.click();

    expect(sounds.bell).toHaveBeenCalledOnce();
  });
});
