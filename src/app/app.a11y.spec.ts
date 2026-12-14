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

  it('has none with the phone menu open either', async () => {
    const menuButton: HTMLButtonElement = fixture.nativeElement.querySelector('.menu-btn');
    // Only phone-sized screens show the menu button. jsdom ignores the media query that
    // reveals it there, and axe skips what is hidden.
    menuButton.style.display = 'grid';
    menuButton.click();
    await fixture.whenStable();

    expect(await problems()).toEqual([]);
  });
});
