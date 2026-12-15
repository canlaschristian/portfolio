import { TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from './media';
import { Motion } from './motion';

describe('Motion', () => {
  const page = document.documentElement;

  function create(reducedMotion = false): Motion {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: reducedMotion }],
    });
    return TestBed.inject(Motion);
  }

  afterEach(() => page.classList.remove('motion-off'));

  it('runs until the visitor pauses it', () => {
    const motion = create();

    expect(motion.on()).toBe(true);
    expect(page.classList.contains('motion-off')).toBe(false);
  });

  it('pauses, and marks the page so the stylesheet stops its endless animations', () => {
    const motion = create();

    motion.toggle();

    expect(motion.on()).toBe(false);
    expect(page.classList.contains('motion-off')).toBe(true);
  });

  it('plays again on the second press', () => {
    const motion = create();

    motion.toggle();
    motion.toggle();

    expect(motion.on()).toBe(true);
    expect(page.classList.contains('motion-off')).toBe(false);
  });

  it('is off from the start for visitors who asked their system for less motion', () => {
    const motion = create(true);

    expect(motion.reduced).toBe(true);
    expect(motion.on()).toBe(false);
  });
});
