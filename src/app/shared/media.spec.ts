import { TestBed } from '@angular/core/testing';
import { FINE_POINTER, REDUCED_MOTION } from './media';

/** Makes `matchMedia` report a match for exactly the given queries. */
function stubMatchMedia(...matching: string[]): void {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matching.includes(query) }));
}

describe('media preferences', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reports reduced motion when the system asks for it', () => {
    stubMatchMedia('(prefers-reduced-motion: reduce)');
    expect(TestBed.inject(REDUCED_MOTION)).toBe(true);
  });

  it('reports full motion when the system has no preference', () => {
    stubMatchMedia();
    expect(TestBed.inject(REDUCED_MOTION)).toBe(false);
  });

  it('reports a fine pointer for mouse and trackpad devices', () => {
    stubMatchMedia('(hover: hover) and (pointer: fine)');
    expect(TestBed.inject(FINE_POINTER)).toBe(true);
  });

  it('reports no fine pointer on touch devices', () => {
    stubMatchMedia('(prefers-reduced-motion: reduce)');
    expect(TestBed.inject(FINE_POINTER)).toBe(false);
  });

  it('falls back to full motion where matchMedia is missing, as when prerendering', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(TestBed.inject(REDUCED_MOTION)).toBe(false);
  });
});
