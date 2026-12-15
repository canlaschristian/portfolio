import { ComponentFixture, TestBed } from '@angular/core/testing';
import { removeFakeFonts, useFakeFonts } from '../../../testing/fake-fonts';
import { Motion } from '../../shared/motion';
import { Footer } from './footer';

describe('Footer', () => {
  let fixture: ComponentFixture<Footer>;
  let el: HTMLElement;

  function create(): void {
    fixture = TestBed.createComponent(Footer);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  /** The footer height as published to the rest of the page. */
  const publishedHeight = () => document.documentElement.style.getPropertyValue('--foot-h');

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    removeFakeFonts();
    document.documentElement.style.removeProperty('--foot-h');
    document.documentElement.classList.remove('motion-off');
  });

  it('dates the copyright with the current year', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2031-03-01T00:00:00Z'));

    create();

    expect(el.textContent).toContain('© 2031 Christian Canlas');
  });

  it('says where he is based', () => {
    create();

    expect(el.textContent).toContain('Metro Manila · GMT+8');
  });

  it('offers a way back to the top', () => {
    create();

    const link = el.querySelector<HTMLAnchorElement>('a[href="#top"]')!;

    expect(link.textContent?.trim()).toBe('Back to top');
  });

  it('tells the page how tall it is, so the last screen can leave room for it', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);

    create();

    expect(publishedHeight()).toBe('115px');
  });

  it('reports its new height when the window is resized', () => {
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);
    create();

    height.mockReturnValue(174);
    window.dispatchEvent(new Event('resize'));

    expect(publishedHeight()).toBe('174px');
  });

  it('reports its height again once the web fonts have loaded and reflowed it', async () => {
    const fontsLoaded = useFakeFonts();
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(115);
    create();

    height.mockReturnValue(121);
    await fontsLoaded();

    expect(publishedHeight()).toBe('121px');
  });

  describe('pause button', () => {
    const button = () => el.querySelector<HTMLButtonElement>('.motion-btn')!;
    const icon = () => button().querySelector('use')!.getAttribute('href');

    it('offers to pause the motion while it is playing', () => {
      create();

      expect(button().textContent?.trim()).toBe('Pause motion');
      expect(icon()).toBe('#i-pause');
    });

    it('pauses the motion when pressed', () => {
      create();

      button().click();

      expect(TestBed.inject(Motion).on()).toBe(false);
    });

    it('offers to play it again once paused', () => {
      create();

      button().click();
      fixture.detectChanges();

      expect(button().textContent?.trim()).toBe('Play motion');
      expect(icon()).toBe('#i-play');
    });

    it('plays the motion again on the second press', () => {
      create();

      button().click();
      button().click();

      expect(TestBed.inject(Motion).on()).toBe(true);
    });
  });
});
