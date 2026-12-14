/**
 * Stand-in for `IntersectionObserver`, which jsdom does not implement.
 * Tests decide when an element enters or leaves view by calling `intersect()`.
 */
export class FakeIntersectionObserver implements IntersectionObserver {
  static readonly instances: FakeIntersectionObserver[] = [];

  readonly root = null;
  readonly rootMargin: string;
  readonly scrollMargin = '0px 0px 0px 0px';
  readonly thresholds: readonly number[];

  private readonly observed = new Set<Element>();

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options: IntersectionObserverInit = {},
  ) {
    this.rootMargin = options.rootMargin ?? '0px 0px 0px 0px';
    this.thresholds = [options.threshold ?? 0].flat();
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  disconnect(): void {
    this.observed.clear();
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  /** Reports `target` as inside or outside the observed area, if it is being watched. */
  report(target: Element, isIntersecting: boolean): void {
    if (!this.observed.has(target)) {
      return;
    }
    const bounds = target.getBoundingClientRect();
    const entry: IntersectionObserverEntry = {
      target,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      boundingClientRect: bounds,
      intersectionRect: bounds,
      rootBounds: null,
      time: performance.now(),
    };
    this.callback([entry], this);
  }
}

/** Tells every observer watching `target` that it entered (or left) view. */
export function intersect(target: Element, isIntersecting = true): void {
  for (const observer of [...FakeIntersectionObserver.instances]) {
    observer.report(target, isIntersecting);
  }
}
