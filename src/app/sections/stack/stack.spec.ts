import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Stack, satellitePosition } from './stack';

describe('satellitePosition', () => {
  it('puts the first logo at three o’clock on a ring with no offset', () => {
    expect(satellitePosition(0, 4, 0)).toEqual({ left: '100.000%', top: '50.000%' });
  });

  it('spaces the logos evenly, clockwise', () => {
    expect(satellitePosition(1, 4, 0)).toEqual({ left: '50.000%', top: '100.000%' });
    expect(satellitePosition(2, 4, 0)).toEqual({ left: '0.000%', top: '50.000%' });
  });

  it('turns the whole ring by its offset', () => {
    expect(satellitePosition(0, 4, Math.PI / 2)).toEqual({ left: '50.000%', top: '100.000%' });
  });
});

describe('Stack', () => {
  let fixture: ComponentFixture<Stack>;
  let el: HTMLElement;

  const chips = () => [...el.querySelectorAll<HTMLButtonElement>('.chip')];
  const chip = (label: string) => chips().find((c) => c.textContent?.trim() === label)!;
  /** The orbiting tile that holds the given logo file. */
  const logo = (file: string) =>
    el.querySelector<HTMLElement>(`.sat img[src$="${file}"]`)!.closest<HTMLElement>('.sat')!;
  const core = () => el.querySelector<HTMLElement>('.core')!;
  const orbit = () => el.querySelector<HTMLElement>('.orbit')!;
  const lit = (target: HTMLElement) => target.classList.contains('hl');

  async function pointAt(target: HTMLElement): Promise<void> {
    target.dispatchEvent(new PointerEvent('pointerenter'));
    await fixture.whenStable();
  }

  async function pointAway(target: HTMLElement): Promise<void> {
    target.dispatchEvent(new PointerEvent('pointerleave'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Stack);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('groups the skills into backend, frontend, and data & tools', () => {
    const groups = [...el.querySelectorAll('.stack-groups h3')].map((h) => h.textContent?.trim());

    expect(groups).toEqual(['Backend', 'Frontend', 'Data & tools']);
  });

  it('lists the front-end skills without React', () => {
    const frontend = [...el.querySelectorAll('.stack-groups ul')[1].querySelectorAll('.chip')].map(
      (c) => c.textContent?.trim(),
    );

    expect(frontend).toEqual(['Angular', 'TypeScript', 'JavaScript', 'Ionic', 'HTML/CSS']);
  });

  it('makes every skill a button, so it can be reached by keyboard and by touch', () => {
    expect(chips().length).toBe(15);
    expect(chips().every((c) => c.tagName === 'BUTTON' && c.type === 'button')).toBe(true);
  });

  it('puts every technology except the centre one into orbit', () => {
    expect(el.querySelectorAll('.sat').length).toBe(15);
    expect(el.querySelector('img[src$="react.svg"]')).toBeNull();
  });

  it('keeps the orbit away from screen readers: the list beside it names everything', () => {
    expect(orbit().getAttribute('aria-hidden')).toBe('true');
  });

  it('gives each skill its small logo, for screens too narrow for the orbit', () => {
    const files = (label: string) =>
      [...chip(label).querySelectorAll('img')].map((img) => img.getAttribute('src'));

    expect(files('Angular')).toEqual(['icons/angular.svg']);
    expect(files('HTML/CSS')).toEqual(['icons/html5.svg', 'icons/css3.svg']);
    expect(chip('Angular').querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('lights up the matching logo while a skill is pointed at', async () => {
    await pointAt(chip('Ionic'));

    expect(lit(logo('ionic.svg'))).toBe(true);
    expect(lit(chip('Ionic'))).toBe(true);
    expect(lit(logo('angular.svg'))).toBe(false);
  });

  it('lights up both logos for a skill that covers two', async () => {
    await pointAt(chip('HTML/CSS'));

    expect(lit(logo('html5.svg'))).toBe(true);
    expect(lit(logo('css3.svg'))).toBe(true);
  });

  it('lights up the logo of the skill that has keyboard focus', async () => {
    chip('Git').focus();
    await fixture.whenStable();

    expect(lit(logo('git.svg'))).toBe(true);

    chip('Git').blur();
    await fixture.whenStable();

    expect(el.querySelector('.hl')).toBeNull();
  });

  it('lights up the logo of a skill that is tapped', async () => {
    chip('SQLite').click();
    await fixture.whenStable();

    expect(lit(logo('sqlite.svg'))).toBe(true);
  });

  it('lights up the skill while one of its logos is pointed at', async () => {
    await pointAt(logo('html5.svg'));

    expect(lit(chip('HTML/CSS'))).toBe(true);
    expect(lit(logo('css3.svg'))).toBe(false);
  });

  it('lights up the centre of the orbit for .NET, and the other way round', async () => {
    await pointAt(chip('.NET'));
    expect(lit(core())).toBe(true);
    await pointAway(chip('.NET'));

    await pointAt(core());
    expect(lit(chip('.NET'))).toBe(true);
  });

  it('holds the orbit still while something is lit', async () => {
    await pointAt(chip('Ionic'));

    expect(orbit().classList.contains('paused')).toBe(true);
  });

  it('clears the light and lets the orbit turn again when the pointer leaves', async () => {
    await pointAt(chip('Ionic'));
    await pointAway(chip('Ionic'));

    expect(el.querySelector('.hl')).toBeNull();
    expect(orbit().classList.contains('paused')).toBe(false);
  });
});
