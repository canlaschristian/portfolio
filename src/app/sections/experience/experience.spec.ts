import { ComponentFixture, TestBed } from '@angular/core/testing';
import { removeFakeFonts, useFakeFonts } from '../../../testing/fake-fonts';
import { Experience } from './experience';

describe('Experience', () => {
  let fixture: ComponentFixture<Experience>;
  let el: HTMLElement;
  /** Finishes loading the web fonts, which changes the size of the tabs. */
  let fontsLoaded: () => Promise<void>;

  const tabs = () => [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = () => [...el.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  const selected = () => tabs().map((tab) => tab.getAttribute('aria-selected'));
  const visible = () => panels().map((panel) => panel.classList.contains('active'));

  const marker = () => el.querySelector<HTMLElement>('.xp-ind')!;

  /** Presses a key on a tab; resolves to whether the tab kept the browser from acting on it. */
  async function press(tab: HTMLButtonElement, key: string): Promise<boolean> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    tab.dispatchEvent(event);
    await fixture.whenStable();
    return event.defaultPrevented;
  }

  /** Gives every tab a box, as layout would: 180px wide, 60px tall, `left` and `top` per index. */
  function layOutTabs(position: (index: number) => { left: number; top: number }): void {
    const index = (tab: HTMLElement) => tabs().indexOf(tab as HTMLButtonElement);
    const stub = (property: 'offsetLeft' | 'offsetTop' | 'offsetWidth' | 'offsetHeight') =>
      vi.spyOn(HTMLElement.prototype, property, 'get');
    stub('offsetWidth').mockReturnValue(180);
    stub('offsetHeight').mockReturnValue(60);
    stub('offsetLeft').mockImplementation(function (this: HTMLElement) {
      return position(index(this)).left;
    });
    stub('offsetTop').mockImplementation(function (this: HTMLElement) {
      return position(index(this)).top;
    });
  }

  beforeEach(async () => {
    fontsLoaded = useFakeFonts();
    fixture = TestBed.createComponent(Experience);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    removeFakeFonts();
  });

  it('lists one tab per employer, most recent first', () => {
    const names = tabs().map((tab) => tab.firstChild?.textContent?.trim());

    expect(names).toEqual(['Global-health', 'iRely', 'B3Advisors', 'Accenture']);
  });

  it('opens on the most recent employer', () => {
    expect(selected()).toEqual(['true', 'false', 'false', 'false']);
    expect(visible()).toEqual([true, false, false, false]);
  });

  it('shows an employer when its tab is clicked', async () => {
    tabs()[2].click();
    await fixture.whenStable();

    expect(selected()).toEqual(['false', 'false', 'true', 'false']);
    expect(visible()).toEqual([false, false, true, false]);
  });

  it('keeps only the selected tab in the keyboard tab order', async () => {
    tabs()[1].click();
    await fixture.whenStable();

    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, 0, -1, -1]);
  });

  it.each(['ArrowDown', 'ArrowRight'])(
    'moves to the next employer on %s and focuses it',
    async (key) => {
      await press(tabs()[0], key);

      expect(selected()).toEqual(['false', 'true', 'false', 'false']);
      expect(document.activeElement).toBe(tabs()[1]);
    },
  );

  it.each(['ArrowUp', 'ArrowLeft'])('moves to the previous employer on %s', async (key) => {
    tabs()[2].click();
    await fixture.whenStable();

    await press(tabs()[2], key);

    expect(selected()).toEqual(['false', 'true', 'false', 'false']);
  });

  it('wraps from the last employer round to the first', async () => {
    tabs()[3].click();
    await fixture.whenStable();

    await press(tabs()[3], 'ArrowDown');

    expect(selected()).toEqual(['true', 'false', 'false', 'false']);
  });

  it('wraps from the first employer back to the last', async () => {
    await press(tabs()[0], 'ArrowUp');

    expect(selected()).toEqual(['false', 'false', 'false', 'true']);
  });

  it('leaves other keys alone', async () => {
    const handled = await press(tabs()[0], 'a');

    expect(selected()).toEqual(['true', 'false', 'false', 'false']);
    expect(handled).toBe(false);
  });

  it('keeps the page from scrolling when an arrow key moves between tabs', async () => {
    const handled = await press(tabs()[0], 'ArrowDown');

    expect(handled).toBe(true);
  });

  describe('marker of the selected tab', () => {
    it('sits beside the tab when the tabs are stacked in a column', async () => {
      layOutTabs((index) => ({ left: 0, top: index * 60 }));

      tabs()[2].click();
      await fixture.whenStable();

      expect(marker().style.width).toBe('2px');
      expect(marker().style.height).toBe('60px');
      expect(marker().style.transform).toBe('translateY(120px)');
    });

    it('sits under the tab when the tabs are laid out in a row, as on tablets and phones', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 980px)' }));
      layOutTabs((index) => ({ left: index * 180, top: 0 }));

      tabs()[1].click();
      await fixture.whenStable();

      // 2px tall, along the bottom edge of a 60px tall tab.
      expect(marker().style.height).toBe('2px');
      expect(marker().style.width).toBe('180px');
      expect(marker().style.transform).toBe('translate(180px, 58px)');
    });

    it('follows its tab when the window is resized', async () => {
      tabs()[1].click();
      await fixture.whenStable();
      layOutTabs((index) => ({ left: 0, top: index * 60 }));

      window.dispatchEvent(new Event('resize'));

      expect(marker().style.transform).toBe('translateY(60px)');
    });

    it('follows its tab once the web fonts have loaded and moved it', async () => {
      tabs()[1].click();
      await fixture.whenStable();
      layOutTabs((index) => ({ left: 0, top: index * 60 }));

      await fontsLoaded();

      expect(marker().style.transform).toBe('translateY(60px)');
    });
  });

  it('ties each tab to its panel for assistive technology', () => {
    for (const [index, tab] of tabs().entries()) {
      const panel = panels()[index];
      expect(tab.getAttribute('aria-controls')).toBe(panel.id);
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    }
  });

  it('shows both iRely roles, newest first, naming the employer once', () => {
    const headings = [...panels()[1].querySelectorAll('h3')].map((h) => h.textContent?.trim());

    expect(headings).toEqual(['Application Developer @ iRely', 'Junior Application Developer']);
  });

  it('names the employer beside a single role', () => {
    expect(panels()[0].querySelector('h3')?.textContent?.trim()).toBe(
      'Full-stack Developer @ Global-health',
    );
  });
});
