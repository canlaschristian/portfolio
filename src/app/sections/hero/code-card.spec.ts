import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REDUCED_MOTION } from '../../shared/media';
import { CodeCard } from './code-card';

const SNIPPET = `var me = new Developer("Christian");

// requirements, then UI/UX
var spec = await me.Plan(yourIdea);

// ASP.NET Web API + SQL Server
var api = await me.Build<Api>(spec);

// Angular on web, Ionic on mobile
var app = await me.Build<App>(api);

// unit + integration tests
await me.Test(api, app);
await me.Ship(app);`;

describe('CodeCard', () => {
  let fixture: ComponentFixture<CodeCard>;

  /** Lets `ms` of time pass and brings the page up to date. */
  function wait(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  /**
   * Lets time pass, a tick at a time, until the code typed so far ends with `text`.
   * Two characters arrive per tick, so wait for whole lines: pass the line break as well.
   */
  function waitForCode(text: string): void {
    for (let ticks = 0; !code().textContent!.endsWith(text); ticks++) {
      if (ticks > 2000) {
        throw new Error(`"${text}" was never typed`);
      }
      wait(10);
    }
  }

  function create(options: { reducedMotion?: boolean; prerendering?: boolean } = {}): void {
    // The flag by which Angular knows it is prerendering; it then runs no after-render work.
    vi.stubGlobal('ngServerMode', options.prerendering ?? false);
    TestBed.configureTestingModule({
      providers: [{ provide: REDUCED_MOTION, useValue: options.reducedMotion ?? false }],
    });
    fixture = TestBed.createComponent(CodeCard);
    fixture.detectChanges();
  }

  const host = () => fixture.nativeElement as HTMLElement;
  const code = () => host().querySelector('.code') as HTMLElement;
  const output = () => host().querySelector('.code-out') as HTMLElement;
  const doneSteps = () =>
    [...host().querySelectorAll('.steps li.done')].map((step) => step.textContent);

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is prerendered finished, for visitors whose browser runs no scripts', () => {
    create({ prerendering: true });

    expect(code().textContent).toBe(SNIPPET);
    expect(output().classList.contains('is-built')).toBe(true);
    expect(host().classList.contains('live')).toBe(false);
  });

  it('starts as an empty editor while the hero arrives', () => {
    create();

    wait(949);

    expect(code().textContent).toBe('');
    expect(host().classList.contains('live')).toBe(true);
  });

  it('types two characters every 20 ms', () => {
    create();

    wait(950);
    expect(code().textContent).toBe('va');

    wait(20);
    expect(code().textContent).toBe('var ');
  });

  it('takes a breath at the end of each line', () => {
    create();
    waitForCode('("Christian");\n');
    const typed = code().textContent;

    wait(89);
    expect(code().textContent).toBe(typed);

    wait(1);
    expect(code().textContent).not.toBe(typed);
  });

  it('types out the whole snippet', () => {
    create();

    wait(10_000);

    expect(code().textContent).toBe(SNIPPET);
  });

  it('colours keywords, type names, method names, strings and comments', () => {
    create();

    wait(10_000);

    expect(code().querySelector('.kw')?.textContent).toBe('var');
    expect(code().querySelector('.type')?.textContent).toBe('Developer');
    expect(code().querySelector('.fn')?.textContent).toBe('Plan');
    expect(code().querySelector('.str')?.textContent).toBe('"Christian"');
    expect(code().querySelector('.com')?.textContent).toBe('// requirements, then UI/UX');
  });

  it('lists the four steps of a delivery under the code', () => {
    create();

    const steps = [...host().querySelectorAll('.steps li')].map((step) => step.textContent);

    expect(steps).toEqual(['plan', 'build', 'test', 'ship']);
  });

  it('ticks off each step as the line that does it is typed', () => {
    create();
    expect(doneSteps()).toEqual([]);

    waitForCode('Plan(yourIdea);\n');
    expect(doneSteps()).toEqual(['plan']);

    // "build" covers both the API and the app, so it waits for the second of the two.
    waitForCode('Build<Api>(spec);\n');
    expect(doneSteps()).toEqual(['plan']);

    waitForCode('Build<App>(api);\n');
    expect(doneSteps()).toEqual(['plan', 'build']);

    waitForCode('Test(api, app);\n');
    expect(doneSteps()).toEqual(['plan', 'build', 'test']);

    waitForCode('Ship(app);');
    expect(doneSteps()).toEqual(['plan', 'build', 'test', 'ship']);
  });

  it('reports a successful build 350 ms after the last character', () => {
    create();
    waitForCode('Ship(app);');

    wait(349);
    expect(output().classList.contains('is-built')).toBe(false);

    wait(1);
    expect(output().classList.contains('is-built')).toBe(true);
    expect(output().textContent).toContain('Build succeeded · 0 errors');
  });

  it('shows the finished snippet and build result straight away under reduced motion', () => {
    create({ reducedMotion: true });

    expect(code().textContent).toBe(SNIPPET);
    expect(doneSteps()).toEqual(['plan', 'build', 'test', 'ship']);
    expect(output().classList.contains('is-built')).toBe(true);
    expect(host().classList.contains('live')).toBe(true);
  });

  it('describes the snippet to screen readers in one sentence', () => {
    create();

    expect(code().getAttribute('role')).toBe('img');
    expect(code().getAttribute('aria-label')).toBe(
      'C# snippet: plan from your idea, build the API and the app, test both, then ship.',
    );
  });

  it('stops typing once it is removed from the page', () => {
    create();
    wait(950);
    fixture.destroy();

    expect(vi.getTimerCount()).toBe(0);
  });
});
