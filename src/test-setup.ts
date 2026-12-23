import { fakeMatchMedia, useMedia } from './testing/fake-media';

// Browser features that the page relies on and jsdom does not provide.
globalThis.matchMedia = fakeMatchMedia;
globalThis.scrollTo = () => undefined;

HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};

// Without a drawing context there is no ride: the page stays plain, as in a browser without WebGL.
HTMLCanvasElement.prototype.getContext = () => null;

beforeEach(() => {
  document.documentElement.className = 'flat';
  history.replaceState(null, '', '/');
  useMedia();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
