import { copyText } from './clipboard';

describe('copyText', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('writes the text to the system clipboard', async () => {
    const written: string[] = [];
    vi.stubGlobal('navigator', {
      clipboard: { writeText: async (text: string) => void written.push(text) },
    });

    await copyText('hello@example.com');

    expect(written).toEqual(['hello@example.com']);
  });

  describe('where the clipboard API is refused or missing', () => {
    /** Text that was selected in a textarea at the moment the page asked the browser to copy. */
    let copied: string[];

    beforeEach(() => {
      copied = [];
      vi.stubGlobal('navigator', {
        clipboard: { writeText: () => Promise.reject(new Error('NotAllowedError')) },
      });
      // jsdom has no execCommand; record what a real browser would have copied.
      document.execCommand = (command: string) => {
        if (command === 'copy') {
          copied.push(document.querySelector('textarea')?.value ?? '');
        }
        return true;
      };
    });

    afterEach(() => {
      delete (document as Partial<Document>).execCommand;
    });

    it('copies through a temporary text field instead', async () => {
      await copyText('hello@example.com');

      expect(copied).toEqual(['hello@example.com']);
    });

    it('removes the temporary text field afterwards', async () => {
      await copyText('hello@example.com');

      expect(document.querySelector('textarea')).toBeNull();
    });
  });
});
