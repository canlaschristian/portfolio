import { FakeIntersectionObserver } from './testing/fake-intersection-observer';

// Browser APIs the page relies on that jsdom does not provide.
globalThis.IntersectionObserver = FakeIntersectionObserver;

globalThis.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) satisfies MediaQueryList;

// jsdom logs a "not implemented" error for canvas; the dot grid simply stays blank in unit tests.
HTMLCanvasElement.prototype.getContext = () => null;

beforeEach(() => {
  FakeIntersectionObserver.instances.length = 0;
});
