import { prepareAtOnce } from './prepare-at-once';

describe('prepareAtOnce', () => {
  /** The scripts that stand in the finished page, in this order. */
  let scripts: readonly Element[];
  let page: Document;

  beforeEach(() => {
    page = document.implementation.createHTMLDocument();
    page.body.innerHTML = '<app-root></app-root>';

    prepareAtOnce(page);

    scripts = [...page.querySelectorAll('script')];
  });

  it('holds the page above everything else, because the rest of it may arrive later', () => {
    expect(page.body.firstElementChild).toBe(scripts[0]);
    expect(scripts[0].textContent).toContain('loading');
  });

  it('fits the giant words below everything else, because it measures them', () => {
    expect(page.body.lastElementChild).toBe(scripts[1]);
    expect(scripts[1].textContent).toContain('.word');
  });

  it('writes scripts that a browser can read', () => {
    for (const { textContent } of scripts) {
      expect(() => new Function(textContent!)).not.toThrow();
    }
  });
});
