/** Every part of the page that the ride measures, moves, fades or listens to. */
export interface Page {
  /** `<html>`: its classes say which shape the page has. */
  readonly root: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly menu: HTMLElement;
  readonly main: HTMLElement;
  /** The short version. While it is open the page behind it stays where it is. */
  readonly sheet: HTMLDialogElement;

  /**
   * The loading screen, and what it shows: the drawn jeepney behind the edge of a curtain, the road,
   * and the words below it.
   */
  readonly loadingScreen: HTMLElement;
  readonly curtain: HTMLElement;
  readonly drawing: HTMLElement;
  readonly road: HTMLElement;
  readonly message: HTMLElement;

  /** The six sections, the text in front of each one, and the block of words at its heart. */
  readonly sections: readonly HTMLElement[];
  readonly fronts: readonly HTMLElement[];
  readonly copies: readonly HTMLElement[];
  /** The ground behind the first section: as high as the screen without an address bar. */
  readonly backdrop: HTMLElement;
  /** The giant words, by section. The one of Projects is painted on the jeepney instead. */
  readonly words: Readonly<Record<'hero' | 'work' | 'tools' | 'contact', HTMLElement>>;

  /** First screen: the button over the jeepney, and the hint to scroll. */
  readonly horn: HTMLElement;
  readonly hint: HTMLElement;
  /** What I do: the three services, and the labels App, API and Database. */
  readonly beats: readonly HTMLElement[];
  readonly labels: readonly HTMLElement[];
  /** Tools: the two lists, and the names in them. Seen from above, the kerb side is on the left. */
  readonly seatLists: readonly HTMLElement[];
  readonly kerbSeats: readonly HTMLElement[];
  readonly farSeats: readonly HTMLElement[];
  /** Experience: the opening card, its line of text, the small road with the years, and the jobs. */
  readonly intro: HTMLElement;
  readonly openingLine: HTMLElement;
  readonly routeMap: HTMLElement;
  readonly years: readonly HTMLElement[];
  readonly jobs: readonly HTMLElement[];
  /** The colour of the next town, which comes up the screen with the road. */
  readonly land: HTMLElement;
  /** Projects: the list, and its cards. */
  readonly shotList: HTMLElement;
  readonly shots: readonly HTMLElement[];
  /** Pointing at one of these makes the brake lights glow. */
  readonly brakes: readonly HTMLElement[];
}

export function findPage(document: Document): Page {
  const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
  const one = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const found = document.querySelector<T>(selector);
    if (!found) {
      throw new Error(`The ride looks for "${selector}", which is not on the page.`);
    }
    return found;
  };

  return {
    root: document.documentElement,
    canvas: one<HTMLCanvasElement>('#ride'),
    menu: one('.menu'),
    main: one('main'),
    sheet: one<HTMLDialogElement>('#sheet'),
    loadingScreen: one('app-loading-screen'),
    curtain: one('app-loading-screen .curtain'),
    drawing: one('app-loading-screen .jeepney'),
    road: one('app-loading-screen .road'),
    message: one('app-loading-screen .message'),
    sections: all('main section'),
    fronts: all('main .front'),
    copies: all('main .copy'),
    backdrop: one('main .back'),
    words: {
      hero: one('#top .word'),
      work: one('#work .word'),
      tools: one('#tools .word'),
      contact: one('#contact .word'),
    },
    horn: one('.horn'),
    hint: one('.scroll-hint'),
    beats: all('.beats li'),
    labels: all('.label'),
    seatLists: all('.seats'),
    kerbSeats: all('.seats.kerb li'),
    farSeats: all('.seats.far li'),
    intro: one('.intro'),
    openingLine: one('.intro .lead'),
    routeMap: one('.route-map'),
    years: all('.route-map a'),
    jobs: all('.job'),
    land: one('.next-ground'),
    shotList: one('.projects'),
    shots: all('.project'),
    brakes: all('[data-brake]'),
  };
}

/** How high the text of section `i` is. */
export function copyHeight(page: Page, i: number): number {
  return page.copies[i].offsetHeight;
}

/** The space that section `i` keeps free below its text. */
export function paddingBelow(page: Page, i: number): number {
  return parseFloat(getComputedStyle(page.fronts[i]).paddingBottom);
}
