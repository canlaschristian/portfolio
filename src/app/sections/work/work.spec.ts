import { TestBed } from '@angular/core/testing';
import { Work } from './work';

describe('Work', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Work);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('shows a card for each project', () => {
    const titles = [...el.querySelectorAll('.work h3')].map((h) => h.textContent);

    expect(titles).toEqual([
      'Inventory & Orders Dashboard',
      'Client Booking Portal',
      'Field Service App',
    ]);
  });

  it('leads with the featured project as the one large card', () => {
    const cards = [...el.querySelectorAll('.work > a')];

    expect(cards.map((card) => card.classList.contains('big'))).toEqual([true, false, false]);
  });

  it('brings the cards in one after another as they scroll into view', () => {
    const delays = [...el.querySelectorAll<HTMLElement>('.work > a')].map((card) =>
      card.style.getPropertyValue('--d'),
    );

    expect(delays).toEqual(['', '120ms', '240ms']);
  });
});
