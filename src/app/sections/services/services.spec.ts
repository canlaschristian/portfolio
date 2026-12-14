import { TestBed } from '@angular/core/testing';
import { Services } from './services';

describe('Services', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('presents the three services in order', () => {
    const titles = [...el.querySelectorAll('.svc h3')].map((h) => h.textContent);

    expect(titles).toEqual(['Backend & APIs', 'Web apps', 'End-to-end delivery']);
  });

  it('numbers the cards 01, 02, 03', () => {
    const numbers = [...el.querySelectorAll('.svc-n')].map((n) => n.textContent);

    expect(numbers).toEqual(['01', '02', '03']);
  });

  it('gives each service its own icon', () => {
    const shapes = [...el.querySelectorAll('.svc-ic svg')].map((svg) => svg.innerHTML);

    expect(shapes.every((shape) => shape.length > 0)).toBe(true);
    expect(new Set(shapes).size).toBe(3);
  });
});
