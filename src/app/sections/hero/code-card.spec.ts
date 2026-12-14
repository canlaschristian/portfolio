import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from '../../shared/media';
import { CodeCard } from './code-card';

const SNIPPET = `var me = new Developer
{
    Name = "Christian Canlas",
    Role = "Full-stack Developer",
    Stack = [".NET", "Angular", "React"],
    Experience = "3+ years",
    OpenToWork = true
};

await me.BuildAsync(yourIdea);`;

describe('CodeCard', () => {
  let fixture: ComponentFixture<CodeCard>;

  /** Lets `ms` of time pass and brings the page up to date. */
  function wait(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  function create(reducedMotion = false): void {
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: reducedMotion }],
    });
    fixture = TestBed.createComponent(CodeCard);
    fixture.detectChanges();
  }

  const code = () => fixture.nativeElement.querySelector('.code') as HTMLElement;
  const buildResult = () => fixture.nativeElement.querySelector('.code-out') as HTMLElement;

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('starts as an empty editor while the hero fades in', () => {
    create();

    wait(2399);

    expect(code().textContent).toBe('');
  });

  it('types two characters every 24 ms', () => {
    create();

    wait(2400);
    expect(code().textContent).toBe('va');

    wait(24);
    expect(code().textContent).toBe('var ');
  });

  it('types out the whole snippet', () => {
    create();

    // 218 characters, two per tick: the 109th and last tick lands at 2400 + 108 * 24 ms.
    wait(4991);
    expect(code().textContent).toBe(SNIPPET.slice(0, -2));

    wait(1);
    expect(code().textContent).toBe(SNIPPET);
  });

  it('colours keywords, types, properties, strings and method names differently', () => {
    create();

    wait(4992);

    expect(code().querySelector('.kw')?.textContent).toBe('var');
    expect(code().querySelector('.type')?.textContent).toBe('Developer');
    expect(code().querySelector('.prop')?.textContent).toBe('Name');
    expect(code().querySelector('.str')?.textContent).toBe('"Christian Canlas"');
    expect(code().querySelector('.fn')?.textContent).toBe('BuildAsync');
  });

  it('reports a successful build 350 ms after the last character', () => {
    create();

    wait(4992 + 349);
    expect(buildResult().classList.contains('show')).toBe(false);

    wait(1);
    expect(buildResult().classList.contains('show')).toBe(true);
  });

  it('shows the finished snippet and build result straight away under reduced motion', () => {
    create(true);

    expect(code().textContent).toBe(SNIPPET);
    expect(buildResult().classList.contains('show')).toBe(true);
  });

  it('stops typing once it is removed from the page', () => {
    create();
    wait(2400);
    fixture.destroy();

    expect(vi.getTimerCount()).toBe(0);
  });
});
