import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SCREEN, SECTION, layOutPage, topOfPart } from '../../testing/fake-layout';
import { App } from '../app';
import { Journey, RunningRide } from './journey';
import { HALTS } from './places';

const JOBS = 3;
const PROJECTS = 4;

/** How far from the top of the screen a part ends up when the page brings it to the middle. */
const MIDDLE = (SCREEN - 100) / 2;

describe('Journey', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;

  const link = (href: string) => page.querySelector<HTMLAnchorElement>(`main a[href="${href}"]`)!;
  const menu = () => page.querySelector<HTMLElement>('.menu')!;

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    page = fixture.nativeElement;
  }

  /** Scrolls by hand. The page then knows that the visitor has chosen the place. */
  function scroll(top: number): void {
    window.dispatchEvent(new Event('wheel'));
    window.scrollTo({ top });
  }

  beforeEach(layOutPage);
  afterEach(() => fixture.destroy());

  describe('on the plain page', () => {
    it('follows a link to its section, in the address and with the focus as well', async () => {
      await open();

      page.querySelector<HTMLAnchorElement>('.menu a[href="#work"]')!.click();

      expect(window.scrollY).toBe(SECTION);
      expect(location.hash).toBe('#work');
      expect(document.activeElement?.id).toBe('work');
    });

    it('brings a job to the middle of the screen, and the focus to the job', async () => {
      await open();

      link('#job-3').click();

      expect(window.scrollY).toBe(topOfPart(JOBS, 3) - MIDDLE);
      expect(document.activeElement?.id).toBe('job-3');
    });

    it('leads from the last stop back to the first screen', async () => {
      await open();
      scroll(5 * SECTION);
      const back = [...page.querySelectorAll<HTMLAnchorElement>('#contact a')].find(
        (one) => one.textContent?.trim() === 'Back to top',
      );
      expect(back).toBeDefined();

      back!.click();

      expect(window.scrollY).toBe(0);
      expect(location.hash).toBe('#top');
      expect(document.activeElement?.id).toBe('top');
    });

    it('leaves a click with the Ctrl key to the browser, which opens a new tab', async () => {
      await open();
      const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
      // Where the browser would act on it, it has to be stopped: jsdom cannot open a tab.
      window.addEventListener('click', (event) => event.preventDefault(), { once: true });

      link('#contact').dispatchEvent(click);

      expect(window.scrollY).toBe(0);
      expect(location.hash).toBe('');
    });

    it('goes back to where the visitor was before the link', async () => {
      await open();
      const secondJob = topOfPart(JOBS, 2) - MIDDLE;
      scroll(secondJob);
      link('#contact').click();
      expect(window.scrollY).not.toBe(secondJob);

      const back = new Promise((resolve) =>
        window.addEventListener('popstate', resolve, { once: true }),
      );
      history.back();
      await back;

      expect(window.scrollY).toBe(secondJob);
    });

    it('opens at the place that was left in the history, as after a reload', async () => {
      history.replaceState({ place: [JOBS, HALTS[JOBS][4], 0] }, '', '/');

      await open();

      expect(window.scrollY).toBe(topOfPart(JOBS, 4) - MIDDLE);
    });

    it('opens at the section in the address', async () => {
      history.replaceState(null, '', '/#projects');

      await open();

      expect(window.scrollY).toBe(4 * SECTION);
    });

    describe('that has been scrolled before the app started', () => {
      const lastJobOnTop = { place: [JOBS, HALTS[JOBS][5], 0] };

      it('leaves the visitor where they are', async () => {
        for (const state of [null, lastJobOnTop]) {
          history.replaceState(state, '', '/#experience');
          window.scrollTo({ top: 4 * SECTION });

          await open();

          expect(window.scrollY).toBe(4 * SECTION);
          expect(location.hash).toBe(''); // Or Chrome goes there when everything has loaded.
          fixture.destroy();
        }
      });

      it('knows from the beginning where they are, for when the phone is turned', async () => {
        history.replaceState(null, '', '/');
        window.scrollTo({ top: topOfPart(JOBS, 4) - MIDDLE });
        await open();

        vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(844);
        window.dispatchEvent(new Event('resize'));

        expect(window.scrollY).toBe(topOfPart(JOBS, 4) - MIDDLE);
      });

      it('still goes to the place in the history if only the browser has followed the address', async () => {
        history.replaceState(lastJobOnTop, '', '/#experience');
        window.scrollTo({ top: JOBS * SECTION });

        await open();

        expect(window.scrollY).toBe(topOfPart(JOBS, 5) - MIDDLE);
      });
    });

    it('leaves the place in the history when the page is left', async () => {
      await open();
      scroll(topOfPart(JOBS, 5) - MIDDLE);

      window.dispatchEvent(new Event('pagehide'));

      expect(history.state.place).toEqual([JOBS, HALTS[JOBS][5], 0]);
    });
  });

  const marked = () => menu().querySelector('[aria-current]')?.textContent?.trim();

  it('marks the section under the menu', async () => {
    await open();
    expect(menu().dataset['on']).toBe('top');
    expect(marked()).toBeUndefined();

    scroll(2 * SECTION);
    await fixture.whenStable();

    expect(menu().dataset['on']).toBe('tools');
    expect(marked()).toBe('Tools');
  });

  it('marks the last section at the end of the page, although it never reaches the menu', async () => {
    const height = 5.5 * SECTION;
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(height);
    await open();

    scroll(height - SCREEN);
    await fixture.whenStable();

    expect(marked()).toBe('Contact');
  });

  describe('in the ride', () => {
    const ride = { bring: vi.fn(), stopHere: vi.fn() } satisfies RunningRide;
    let journey: Journey;

    /** The ride starts while the visitor is at a scroll position of the plain page. */
    async function startRide(top = 0): Promise<void> {
      await open();
      if (top) {
        scroll(top);
      }
      journey = TestBed.inject(Journey);
      journey.board(ride);
      document.documentElement.classList.remove('flat');
      journey.bring();
    }

    beforeEach(() => {
      ride.bring.mockReset();
      ride.stopHere.mockReset();
    });

    it('starts where the visitor is reading', async () => {
      await startRide(topOfPart(JOBS, 2) - MIDDLE);

      expect(ride.bring).toHaveBeenLastCalledWith([JOBS, HALTS[JOBS][2], 0], false);
    });

    it('cuts to a section that a link leads to', async () => {
      await startRide();

      link('#contact').click();

      expect(ride.bring).toHaveBeenLastCalledWith([5, 0, 0], false);
    });

    it('drives to a job that a year on the route map leads to', async () => {
      await startRide();

      link('#job-4').click();

      expect(ride.bring).toHaveBeenLastCalledWith([JOBS, HALTS[JOBS][4], 0], true);
    });

    it('goes on from the place it was in when its shape changes', async () => {
      await startRide();
      journey.note([JOBS, 0.4, 0]);

      journey.bring();

      expect(ride.bring).toHaveBeenLastCalledWith([JOBS, 0.4, 0], false);
    });

    it('comes to rest again if the browser has scrolled on a little to show a whole button', async () => {
      await startRide();
      ride.bring.mockReset();

      scroll(SECTION - SCREEN + 16);
      page.querySelector<HTMLElement>('#top .front a')!.focus();

      expect(ride.bring).toHaveBeenLastCalledWith([0, 0, 0], false);
    });

    describe('when the Tab key comes to the link of a project', () => {
      const project = () => page.querySelector<HTMLElement>('.project:has(a)')!;
      const place = () => [PROJECTS, HALTS[PROJECTS][1], 0];

      it('brings that project from any other section', async () => {
        await startRide();
        ride.bring.mockReset();

        project().querySelector('a')!.focus();

        expect(ride.bring).toHaveBeenLastCalledWith(place(), false);
      });

      it('brings it although the browser has already scrolled to its section', async () => {
        await startRide();
        ride.bring.mockReset();

        project().classList.add('open'); // The covers are up until Projects comes into view.
        scroll(PROJECTS * SECTION);
        project().querySelector('a')!.focus();

        expect(ride.bring).toHaveBeenLastCalledWith(place(), false);
      });

      it('brings it back when another one is on show, as on a phone', async () => {
        await startRide(PROJECTS * SECTION);
        ride.bring.mockReset();

        project().classList.remove('on');
        project().querySelector('a')!.focus();

        expect(ride.bring).toHaveBeenLastCalledWith(place(), false);
      });

      it('opens its window if the rain cover there is still down', async () => {
        await startRide(PROJECTS * SECTION);
        ride.bring.mockReset();

        project().querySelector('a')!.focus();

        expect(ride.bring).toHaveBeenLastCalledWith(place(), false);
      });

      it('stays where it is when that project is on show', async () => {
        await startRide(PROJECTS * SECTION);
        ride.bring.mockReset();

        project().classList.add('open');
        project().querySelector('a')!.focus();

        expect(ride.bring).not.toHaveBeenCalled();
      });
    });

    it('passes a pull on the cord on to the jeepney, but not from the plain page', async () => {
      await startRide();

      journey.stopHere();
      expect(ride.stopHere).toHaveBeenCalledOnce();

      document.documentElement.classList.add('flat');
      journey.stopHere();
      expect(ride.stopHere).toHaveBeenCalledOnce();
    });
  });
});
