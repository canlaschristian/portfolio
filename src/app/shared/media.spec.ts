import { tooLow } from './media';

describe('tooLow', () => {
  afterEach(() => document.documentElement.removeAttribute('style'));

  it('is the same query as in the stylesheets', () => {
    expect(tooLow(document)).toBe('(max-height: 519px)');
  });

  it('asks for a higher window where all letters are enlarged', () => {
    document.documentElement.style.setProperty('--enlarged', '1.3');

    expect(tooLow(document)).toBe('(max-height: 675px)');
  });
});
