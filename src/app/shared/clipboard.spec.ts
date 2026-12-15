import { copyText } from './clipboard';

describe('copyText', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('writes the text to the system clipboard', async () => {
    const written: string[] = [];
    vi.stubGlobal('navigator', {
      clipboard: { writeText: async (text: string) => void written.push(text) },
    });

    const copied = await copyText('hello@example.com');

    expect(written).toEqual(['hello@example.com']);
    expect(copied).toBe(true);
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
      const worked = await copyText('hello@example.com');

      expect(copied).toEqual(['hello@example.com']);
      expect(worked).toBe(true);
    });

    it('removes the temporary text field afterwards', async () => {
      await copyText('hello@example.com');

      expect(document.querySelector('textarea')).toBeNull();
    });

    it('hands the focus back to the button that asked for the copy', async () => {
      const button = document.createElement('button');
      document.body.append(button);
      button.focus();

      await copyText('hello@example.com');

      expect(document.activeElement).toBe(button);
    });

    it('says so when the browser refuses that as well', async () => {
      document.execCommand = () => false;

      expect(await copyText('hello@example.com')).toBe(false);
    });

    it('says so when the browser cannot copy at all', async () => {
      delete (document as Partial<Document>).execCommand;

      expect(await copyText('hello@example.com')).toBe(false);
      expect(document.querySelector('textarea')).toBeNull();
    });
  });
});
