import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Project } from '../../content/projects';
import { FINE_POINTER, REDUCED_MOTION } from '../../shared/media';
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
  template: `<a appProjectCard [project]="project()"></a>`,
})
class Host {
  readonly project = signal(SAMPLE);
}

describe('ProjectCard', () => {
  let fixture: ComponentFixture<Host>;
  let card: HTMLAnchorElement;
  /** Whether the card had cancelled the last click by the time it bubbled up. */
  let cancelled: boolean | undefined;

  async function show(project: Project): Promise<void> {
    fixture.componentInstance.project.set(project);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    card = fixture.nativeElement.querySelector('a');

    cancelled = undefined;
    fixture.nativeElement.addEventListener('click', (event: Event) => {
      cancelled = event.defaultPrevented;
      event.preventDefault(); // jsdom cannot follow real links
    });
  });

  it('shows the project title, summary and category', () => {
    expect(card.querySelector('h3')?.textContent).toBe('Inventory & Orders Dashboard');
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

  describe('a project without a link yet', () => {
    it('goes nowhere when clicked', () => {
      card.click();

      expect(card.getAttribute('href')).toBe('#');
      expect(cancelled).toBe(true);
    });
  });

  describe('a project with a link', () => {
    beforeEach(() => show({ ...SAMPLE, url: 'https://example.com/case-study' }));

    it('opens the project in a new tab without handing over the page', () => {
      expect(card.getAttribute('href')).toBe('https://example.com/case-study');
      expect(card.target).toBe('_blank');
      expect(card.rel).toContain('noopener');
    });

    it('lets the click through', () => {
      card.click();

      expect(cancelled).toBe(false);
    });
  });
});

describe('ProjectCard under the pointer', () => {
  let card: HTMLAnchorElement;
  const inner = () => card.querySelector<HTMLElement>('.proj-in')!;

  function create(device: { finePointer: boolean; reducedMotion?: boolean }): void {
    TestBed.configureTestingModule({
      providers: [
        { provide: FINE_POINTER, useValue: device.finePointer },
        { provide: REDUCED_MOTION, useValue: device.reducedMotion ?? false },
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    card = fixture.nativeElement.querySelector('a');
  }

  /** Moves the pointer to a spot on a card that is 400px wide and 300px tall. */
  function pointTo(x: number, y: number): void {
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 300));
    card.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
  }

  afterEach(() => vi.restoreAllMocks());

  it('leans towards the pointer on a device with a mouse', () => {
    create({ finePointer: true });

    // Three quarters across (6deg * 0.25) and three tenths down (6deg * 0.2).
    pointTo(300, 90);

    expect(inner().style.transform).toBe('perspective(1000px) rotateY(1.5deg) rotateX(1.2deg)');
  });

  it('puts the highlight under the pointer', () => {
    create({ finePointer: true });

    pointTo(300, 90);

    expect(inner().style.getPropertyValue('--sx')).toBe('75.0%');
    expect(inner().style.getPropertyValue('--sy')).toBe('30.0%');
  });

  it('settles back when the pointer leaves', () => {
    create({ finePointer: true });
    pointTo(300, 90);

    card.dispatchEvent(new PointerEvent('pointerleave'));

    expect(inner().style.transform).toBe('');
  });

  it('stays flat on touch screens', () => {
    create({ finePointer: false });

    pointTo(300, 90);

    expect(inner().style.transform).toBe('');
  });

  it('stays flat for visitors who prefer reduced motion', () => {
    create({ finePointer: true, reducedMotion: true });

    pointTo(300, 90);

    expect(inner().style.transform).toBe('');
  });
});
