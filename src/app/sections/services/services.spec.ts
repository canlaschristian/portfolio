import { TestBed } from '@angular/core/testing';
import { Services } from './services';

describe('Services', () => {
  let el: HTMLElement;

  const cards = () => [...el.querySelectorAll<HTMLElement>('.svc')];
  const texts = (root: Element, selector: string) =>
    [...root.querySelectorAll(selector)].map((node) => node.textContent?.trim());

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Services);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('presents the three services in order', () => {
    expect(texts(el, '.svc h3')).toEqual([
      'Backend & APIs',
      'Web & mobile apps',
      'End-to-end delivery',
    ]);
  });

  it('gives each service its own icon', () => {
    const icons = cards().map((card) => card.querySelector('.svc-ic use')?.getAttribute('href'));

    expect(icons).toEqual(['#i-server', '#i-layout', '#i-flow']);
  });

  it('says in three ticked lines what each service includes', () => {
    expect(cards().map((card) => texts(card, '.svc-list li'))).toEqual([
      [
        'Web APIs in ASP.NET and C#',
        'SQL Server query design and tuning',
        'Unit and integration tests',
      ],
      [
        'Angular web apps',
        'Cross-platform mobile apps with Ionic',
        'Front ends wired to live APIs',
      ],
      [
        'Requirements and solution design',
        'UI/UX before the code',
        'Code reviews and tested releases',
      ],
    ]);
  });

  it('tags each service with the tools it is done with', () => {
    expect(cards().map((card) => texts(card, '.tag'))).toEqual([
      ['ASP.NET Web API', 'C#', 'SQL Server'],
      ['Angular', 'Ionic', 'TypeScript'],
      ['Azure DevOps', 'Code review', 'Unit & integration tests'],
    ]);
  });

  it('staggers the ticks of a list, so they draw in one after another', () => {
    const order = [...cards()[0].querySelectorAll<SVGElement>('.svc-list .ic')].map((tick) =>
      tick.style.getPropertyValue('--i'),
    );

    expect(order).toEqual(['0', '1', '2']);
  });
});
