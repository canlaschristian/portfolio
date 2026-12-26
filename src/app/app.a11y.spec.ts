import { ComponentFixture, TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { App } from './app';

/**
 * Checks names, roles, ARIA use, landmarks and heading order across the whole page.
 * jsdom does no layout or painting, so colour contrast is left out here: run axe in a
 * real browser to check that.
 */
describe('App accessibility', () => {
  let fixture: ComponentFixture<App>;

  /** Runs axe over the page; resolves to one line per problem found. */
  async function problems(): Promise<string[]> {
    const results = await axe.run(fixture.nativeElement, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
      rules: { 'color-contrast': { enabled: false } },
    });
    return results.violations.flatMap((rule) =>
      rule.nodes.map((node) => `${rule.id}: ${node.target.join(' ')}`),
    );
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  it('has no problems that axe can detect', async () => {
    expect(await problems()).toEqual([]);
  });

  it('has none while the page waits for the ride', async () => {
    document.documentElement.classList.add('loading');

    expect(await problems()).toEqual([]);
  });

  it('has none with the short version open either', async () => {
    fixture.nativeElement.querySelector('.menu button').click();
    await fixture.whenStable();

    expect(await problems()).toEqual([]);
  });

  it('has none while it says where to write to', async () => {
    fixture.nativeElement.querySelector('#contact [data-brake]').click();
    await fixture.whenStable();

    expect(await problems()).toEqual([]);
  });
});
