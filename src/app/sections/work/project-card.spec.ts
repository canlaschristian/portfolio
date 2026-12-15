import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Project } from '../../content/projects';
import { FINE_POINTER } from '../../shared/media';
import { ProjectCard } from './project-card';

const SAMPLE: Project = {
  title: 'Inventory & Orders Dashboard',
  summary: 'Stock, orders and suppliers in one real-time view.',
  kind: 'Web app',
  tags: ['ASP.NET Web API', 'Angular'],
  visual: 'dashboard',
  sample: true,
};

@Component({
  imports: [ProjectCard],
  template: `<article appProjectCard [project]="project()"></article>`,
})
class Host {
  readonly project = signal(SAMPLE);
}

describe('ProjectCard', () => {
  let fixture: ComponentFixture<Host>;
  let card: HTMLElement;

  async function show(project: Project): Promise<void> {
    fixture.componentInstance.project.set(project);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: FINE_POINTER, useValue: true }] });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    card = fixture.nativeElement.querySelector('article');
  });

  afterEach(() => vi.restoreAllMocks());

  it('shows the project title, summary and category', () => {
    expect(card.querySelector('h3')?.textContent?.trim()).toBe('Inventory & Orders Dashboard');
    expect(card.querySelector('p')?.textContent).toBe(
      'Stock, orders and suppliers in one real-time view.',
    );
    expect(card.querySelector('.when')?.textContent).toBe('Web app');
  });

  it('lists the technologies used', () => {
    const tags = [...card.querySelectorAll('.tag')].map((tag) => tag.textContent);

    expect(tags).toEqual(['ASP.NET Web API', 'Angular']);
  });

  it('flags placeholder work as a sample', () => {
    expect(card.querySelector('.sample')?.textContent).toBe('Sample');
  });

  it('drops the sample badge for real work', async () => {
    await show({ ...SAMPLE, sample: false });

    expect(card.querySelector('.sample')).toBeNull();
  });

  it('gives only the featured project the large card', async () => {
    expect(card.classList.contains('big')).toBe(false);

    await show({ ...SAMPLE, featured: true });

    expect(card.classList.contains('big')).toBe(true);
  });

  it.each([
    ['dashboard', '.m-chart'],
    ['calendar', '.cal-grid'],
    ['phone', '.phone'],
  ] as const)('draws the %s illustration when the project asks for it', async (visual, marker) => {
    await show({ ...SAMPLE, visual });

    expect(card.querySelector(marker)).not.toBeNull();
    expect(card.querySelectorAll('.m-chart, .cal-grid, .phone').length).toBe(1);
  });

  it('keeps the illustration away from screen readers', () => {
    expect(card.querySelector('.vis')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('lets a soft light follow the pointer across it', () => {
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 200, 400, 300));

    card.dispatchEvent(new PointerEvent('pointermove', { clientX: 400, clientY: 290 }));

    expect(card.classList.contains('spot')).toBe(true);
    expect(card.style.getPropertyValue('--mx')).toBe('300px');
    expect(card.style.getPropertyValue('--my')).toBe('90px');
  });

  describe('a project without a link yet', () => {
    it('is not a link, so nothing on it leads nowhere', () => {
      expect(card.querySelector('a')).toBeNull();
    });
  });

  describe('a project with a link', () => {
    const link = () => card.querySelector<HTMLAnchorElement>('h3 a')!;

    beforeEach(() => show({ ...SAMPLE, url: 'https://example.com/case-study' }));

    it('makes its title the link', () => {
      expect(link().textContent?.trim()).toBe('Inventory & Orders Dashboard');
      expect(link().getAttribute('href')).toBe('https://example.com/case-study');
    });

    it('opens the project in a new tab without handing over the page', () => {
      expect(link().target).toBe('_blank');
      expect(link().rel).toContain('noopener');
    });
  });
});
