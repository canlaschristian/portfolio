import { DOCUMENT, InjectionToken, inject } from '@angular/core';

function matches(query: string): boolean {
  // `matchMedia` does not exist while the page is prerendered on the server.
  return inject(DOCUMENT).defaultView?.matchMedia?.(query).matches ?? false;
}

/** True when the visitor asked their system to minimise motion. */
export const REDUCED_MOTION = new InjectionToken<boolean>('REDUCED_MOTION', {
  providedIn: 'root',
  factory: () => matches('(prefers-reduced-motion: reduce)'),
});

/** True on devices with a mouse or trackpad, where hover effects make sense. */
export const FINE_POINTER = new InjectionToken<boolean>('FINE_POINTER', {
  providedIn: 'root',
  factory: () => matches('(hover: hover) and (pointer: fine)'),
});
