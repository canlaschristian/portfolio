import { TestBed } from '@angular/core/testing';
import { PROJECTS } from '../../content/projects';
import { Projects } from './projects';

describe('Projects', () => {
  let cards: HTMLElement[];

  const links = (card: HTMLElement) =>
    [...card.querySelectorAll('a')].map(({ textContent, href }) => [textContent.trim(), href]);

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    cards = [...fixture.nativeElement.querySelectorAll('.project')];
  });

  it('leads to every real project, and says who else has a part in its picture', () => {
    const real = PROJECTS.flatMap(({ site, credit }, i) => (site ? [{ i, site, credit }] : []));

    expect(real.length).toBeGreaterThan(0);
    for (const { i, site, credit } of real) {
      expect(links(cards[i])).toEqual([
        [`Open ${site} in a new tab`, `https://${site}/`],
        ...(credit ? [[`${credit.text} (opens in a new tab)`, credit.url]] : []),
      ]);
    }
  });

  it('stays open in its own tab when the visitor goes to one of them', () => {
    const targets = cards.flatMap((card) => [...card.querySelectorAll('a')].map((a) => a.target));

    expect(new Set(targets)).toEqual(new Set(['_blank']));
  });

  it('says on the strip of every card what the project is made with', () => {
    PROJECTS.forEach(({ tools }, i) => {
      const strip = cards[i].querySelector('footer')!;

      expect(strip.lastElementChild!.textContent).toBe(tools);
    });
  });

  it('says of every sample that it is one, and leads nowhere from there', () => {
    PROJECTS.forEach(({ site }, i) => {
      expect(cards[i].textContent.includes('Sample')).toBe(!site);
      expect(links(cards[i]).length > 0).toBe(!!site);
    });
  });
});
