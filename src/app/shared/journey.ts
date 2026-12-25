import { DOCUMENT, DestroyRef, Service, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { lettersArrived } from './letters';
import { WIDE } from './media';
import { PageFit } from './page-fit';
import {
  HALTS,
  PARTS,
  Place,
  SECTIONS,
  SectionId,
  firstHalt,
  nearestHalt,
  outOfChange,
  placeIn,
  placeOf,
} from './places';

/** What the page asks of the ride while it runs. */
export interface RunningRide {
  /** Scrolls to a place. */
  bring(place: Place, smooth: boolean): void;
  /** The cord was pulled, and the page is at the last stop: the jeepney rolls in and brakes. */
  stopHere(): void;
}

/** Whether a click on a link opens a new tab or window, and leaves this page as it is. */
export function opensElsewhere(click: MouseEvent): boolean {
  return click.ctrlKey || click.metaKey || click.shiftKey || click.altKey;
}

/** How long to wait before the place is written into the browser's history again. */
const SAVE_EVERY = 400;

/**
 * Knows where the visitor is, and brings them where a link leads. The browser's history keeps the
 * place too, so a reload and the back button return to it.
 */
@Service()
export class Journey {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);
  private readonly pageFit = inject(PageFit);

  private readonly underMenu = signal<SectionId>('top');
  /** The section that is under the menu. */
  readonly section = this.underMenu.asReadonly();

  private place: Place = [0, 0, 0];

  /**
   * Whether a link, the history or a new shape of the page chose the place, and the visitor has not
   * moved since. As long as that is so, the page returns to it whenever its measures change.
   */
  private isChosen = false;

  private ride: RunningRide | null = null;
  private saving: ReturnType<typeof setTimeout> | undefined;

  /** Starts to follow the visitor. Called once, when the page has been rendered. */
  start(): void {
    const view = this.view;
    this.pageFit.fit();
    view.history.scrollRestoration = 'manual';
    this.listen();

    const { history, location } = view;
    const id = location.hash.slice(1);
    const kept = placeIn(history.state) ?? (id ? placeOf(id, this.isWide()) : null);
    if (this.hasMovedOn(id)) {
      this.place = this.placeOnPlainPage();
      // The address no longer says where the visitor is. Chrome would still bring them there, as
      // soon as everything has loaded.
      history.replaceState(history.state, '', location.pathname + location.search);
    } else if (kept) {
      this.place = kept;
      this.turnPlainPage();
    }
    this.updateSection();

    // The letters come after the first paint, and lines may break differently then.
    const settle = () => {
      this.pageFit.fit();
      this.returnToPlace();
    };
    void lettersArrived(this.document).then(settle);
    void this.document.fonts?.ready.then(settle);
  }

  /** The ride is ready to go: from now on it shows the place, and the plain page does not. */
  board(ride: RunningRide): void {
    if (!this.isChosen) {
      this.place = this.placeOnPlainPage();
    }
    if (!this.isWide()) {
      this.place = outOfChange(this.place);
    }
    this.ride = ride;
  }

  /** The visitor has scrolled the ride to a place. */
  note(place: Place): void {
    this.place = place;
    this.saveSoon();
  }

  /** Brings the page to the current place, whatever shape it has. */
  bring(smooth = false): void {
    if (this.ride && !this.isPlain()) {
      this.ride.bring(this.place, smooth);
    } else {
      this.turnPlainPage();
    }
  }

  /** The cord was pulled. The link that it hangs on has already led to the last stop. */
  stopHere(): void {
    if (!this.isPlain()) {
      this.ride?.stopHere();
    }
  }

  /**
   * Somebody moves through the page with the Tab key. In the ride the whole section comes to rest,
   * so that what is in focus has never faded out. A project also gets its window opened.
   */
  followFocus(event: FocusEvent): void {
    const target = event.target as HTMLElement;
    const section = target.closest('section');
    if (!section || this.isPlain() || !target.matches(':focus-visible')) {
      return;
    }
    if (target.tabIndex < 0) {
      return; // The Tab key does not come here: a link has, and it has chosen the place itself.
    }
    // The browser may already have scrolled here by itself, or a little too far to show a whole
    // button. The ride hears of that later, so `place` still says what was on show before.
    const [shown, , change] = this.place;
    const { top, bottom } = section.getBoundingClientRect();
    const fillsScreen = top <= 1 && bottom >= this.view.innerHeight - 1;
    const isAtRest = SECTIONS[shown] === section.id && !change && fillsScreen;
    const project = target.closest('.project');
    const isShown = !project || project.matches('.on.open');
    if (!isAtRest || !isShown) {
      this.choose(placeOf((project ?? section).id, this.isWide()));
      this.bring();
    }
  }

  /** The menu, and the browser's own bar on a phone, take the colour of the section under them. */
  updateSection(): void {
    const reached = this.sections.filter(({ offsetTop }) => offsetTop <= this.view.scrollY + 34);
    const index = this.isAtEnd() ? SECTIONS.length - 1 : Math.max(0, reached.length - 1);
    if (this.section() !== SECTIONS[index]) {
      this.underMenu.set(SECTIONS[index]);
      this.meta.updateTag({
        name: 'theme-color',
        content: this.view.getComputedStyle(this.sections[index]).backgroundColor,
      });
    }
  }

  private get view(): Window {
    return this.document.defaultView!;
  }

  private get sections(): readonly HTMLElement[] {
    return SECTIONS.map((id) => this.document.getElementById(id)!);
  }

  private isWide(): boolean {
    return this.view.matchMedia(WIDE).matches;
  }

  private isPlain(): boolean {
    return this.document.documentElement.classList.contains('flat');
  }

  /** On the plain page the last section is often too short to reach the top of the screen. */
  private isAtEnd(): boolean {
    const { scrollY, innerHeight } = this.view;
    return scrollY > 40 && scrollY + innerHeight > this.document.documentElement.scrollHeight - 4;
  }

  /**
   * Whether the visitor has scrolled on before the app was there. By itself the browser stays at the
   * top of the page, or goes to the element that the address names.
   */
  private hasMovedOn(id: string): boolean {
    const { scrollY, innerHeight } = this.view;
    const named = this.document.getElementById(id);
    const lowest = this.document.documentElement.scrollHeight - innerHeight;
    const start = named ? Math.min(named.getBoundingClientRect().top + scrollY, lowest) : 0;
    return scrollY > 40 && Math.abs(scrollY - start) > 100;
  }

  private listen(): void {
    const view = this.view;
    const root = this.document.documentElement;
    const listening = new AbortController();
    this.destroyRef.onDestroy(() => {
      listening.abort();
      clearTimeout(this.saving);
    });
    const { signal } = listening;

    // In the capture phase: the page is already there when a link's own listeners run.
    this.document.addEventListener('click', (event) => this.follow(event), {
      signal,
      capture: true,
    });
    view.addEventListener(
      'popstate',
      ({ state }) => {
        this.choose(placeIn(state) ?? placeOf(view.location.hash.slice(1) || 'top', this.isWide()));
        this.bring();
      },
      { signal },
    );
    view.addEventListener('pagehide', () => this.save(), { signal });
    view.addEventListener('load', () => this.returnToPlace(), { signal });

    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
      view.addEventListener(type, () => (this.isChosen = false), {
        signal,
        passive: true,
        capture: true,
      });
    }
    view.addEventListener(
      'scroll',
      () => {
        this.updateSection();
        if (this.isPlain()) {
          this.note(this.isChosen ? this.place : this.placeOnPlainPage());
        }
      },
      { signal, passive: true },
    );

    let width = root.clientWidth;
    view.addEventListener(
      'resize',
      () => {
        if (this.isPlain()) {
          this.pageFit.fit();
          if (width !== root.clientWidth) {
            this.turnPlainPage();
          }
        }
        width = root.clientWidth;
      },
      { signal },
    );
  }

  /** Follows a link inside the page. Each one is a step in the browser's history, as anywhere else. */
  private follow(event: MouseEvent): void {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && this.document.getElementById(link.hash.slice(1));
    if (!target || opensElsewhere(event)) {
      return;
    }
    event.preventDefault();
    this.save();
    this.choose(placeOf(target.id, this.isWide()));

    const { history, location } = this.view;
    const state = { place: this.place };
    if (location.hash === link.hash) {
      history.replaceState(state, '', link.hash);
    } else {
      history.pushState(state, '', link.hash);
    }
    this.bring('smooth' in link.dataset);
    target.focus({ preventScroll: true });
  }

  private choose(place: Place): void {
    this.place = place;
    this.isChosen = true;
  }

  private returnToPlace(): void {
    if (this.isChosen && this.isPlain()) {
      this.turnPlainPage();
    }
  }

  /** The place on the plain page: that of the part nearest to the middle of the screen. */
  private placeOnPlainPage(): Place {
    if (this.isAtEnd()) {
      return [SECTIONS.length - 1, 0, 0];
    }

    const { scrollY, innerHeight } = this.view;
    let nearest = Infinity;
    let place = this.place;
    PARTS.forEach((_, section) =>
      this.partsOf(section).forEach((part, i) => {
        const { top, bottom } = part.getBoundingClientRect();
        const distance = Math.abs(top + bottom - innerHeight);
        if (distance < nearest) {
          nearest = distance;
          place = [section, HALTS[section][i], 0];
        }
      }),
    );
    // From the first screen on there is only the way to the second one.
    return place[0] ? place : [0, 0, Math.min(1, scrollY / this.sections[1].offsetTop)];
  }

  /** Brings the plain page to the current place. */
  private turnPlainPage(): void {
    const { scrollY, innerHeight } = this.view;
    let [section, through, change] = this.place;
    if (section && change > 0.5) {
      section++;
      through = 0;
      change = 0;
    }

    let top = this.sections[section].offsetTop;
    const halt = nearestHalt(section, through);
    if (section === 0) {
      top = change * this.sections[1].offsetTop;
    } else if (halt > firstHalt(section, this.isWide())) {
      const part = this.partsOf(section)[halt].getBoundingClientRect();
      top = scrollY + part.top - Math.max(64, (innerHeight - part.height) / 2);
    }
    this.isChosen = true;
    this.view.scrollTo({ top, behavior: 'instant' });
  }

  private partsOf(section: number): readonly HTMLElement[] {
    return [...this.document.querySelectorAll<HTMLElement>(PARTS[section])];
  }

  private saveSoon(): void {
    this.saving ??= setTimeout(() => this.save(), SAVE_EVERY);
  }

  private save(): void {
    clearTimeout(this.saving);
    this.saving = undefined;
    const { history } = this.view;
    try {
      history.replaceState({ ...history.state, place: this.place }, '');
    } catch {
      // Safari refuses more than a hundred of these in half a minute. The next one will do.
    }
  }
}
