import { PARTS, SECTIONS } from '../app/shared/places';

/** How high each section is, how high the window is, and where the parts of a section are in it. */
export const SECTION = 1000;
export const SCREEN = 800;
const FIRST_PART = 100;
const EACH_PART = 150;
const PART = 100;

/** Where a part of the plain page is, such as the second job: its top edge, from that of the page. */
export function topOfPart(section: number, part: number): number {
  return section * SECTION + FIRST_PART + part * EACH_PART;
}

/**
 * Lays out the plain page, which jsdom does not do: six sections, one below the other, with their
 * parts one below the other in them. `scrollTo` really scrolls, and tells the page.
 */
export function layOutPage(): void {
  let scrolled = 0;
  const sectionOf = (element: Element) =>
    Math.max(0, SECTIONS.indexOf(element.closest('section')?.id as (typeof SECTIONS)[number]));

  vi.stubGlobal('innerHeight', SCREEN);
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrolled);
  vi.spyOn(window, 'scrollTo').mockImplementation(((options: ScrollToOptions) => {
    scrolled = options.top ?? 0;
    window.dispatchEvent(new Event('scroll'));
  }) as typeof window.scrollTo);

  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    SECTIONS.length * SECTION,
  );
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return sectionOf(this) * SECTION;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const section = sectionOf(this);
    if (this.tagName === 'SECTION') {
      return new DOMRect(0, section * SECTION - scrolled, 1200, SECTION);
    }
    const part = [...document.querySelectorAll(PARTS[section])].indexOf(this);
    return new DOMRect(0, topOfPart(section, Math.max(0, part)) - scrolled, 600, PART);
  });
}
