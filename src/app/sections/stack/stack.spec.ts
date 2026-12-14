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

  const chip = (label: string) =>
    [...el.querySelectorAll<HTMLElement>('.chip')].find((c) => c.textContent?.trim() === label)!;
  /** The orbiting tile that holds the given logo file. */
  const logo = (file: string) =>
    el.querySelector<HTMLElement>(`.sat img[src$="${file}"]`)!.closest<HTMLElement>('.sat')!;
  const core = () => el.querySelector<HTMLElement>('.core')!;
  const orbit = () => el.querySelector<HTMLElement>('.orbit')!;

  async function hover(target: HTMLElement): Promise<void> {
    target.dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
  }

  async function leave(target: HTMLElement): Promise<void> {
    target.dispatchEvent(new MouseEvent('mouseleave'));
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

  it('puts every technology except the centre one into orbit', () => {
    expect(el.querySelectorAll('.sat').length).toBe(16);
  });

  it('lights up the matching logo while a skill is hovered', async () => {
    await hover(chip('React'));

    expect(logo('react.svg').classList.contains('hl')).toBe(true);
    expect(chip('React').classList.contains('hl')).toBe(true);
    expect(logo('angular.svg').classList.contains('hl')).toBe(false);
  });

  it('lights up both logos for a skill that covers two', async () => {
    await hover(chip('HTML/CSS'));

    expect(logo('html5.svg').classList.contains('hl')).toBe(true);
    expect(logo('css3.svg').classList.contains('hl')).toBe(true);
  });

  it('lights up the skill while one of its logos is hovered', async () => {
    await hover(logo('html5.svg'));

    expect(chip('HTML/CSS').classList.contains('hl')).toBe(true);
    expect(logo('css3.svg').classList.contains('hl')).toBe(false);
  });

  it('lights up the centre of the orbit for .NET, and the other way round', async () => {
    await hover(chip('.NET'));
    expect(core().classList.contains('hl')).toBe(true);
    await leave(chip('.NET'));

    await hover(core());
    expect(chip('.NET').classList.contains('hl')).toBe(true);
  });

  it('holds the orbit still while something is highlighted', async () => {
    await hover(chip('React'));

    expect(orbit().classList.contains('paused')).toBe(true);
  });

  it('clears the highlight and lets the orbit turn again when the pointer leaves', async () => {
    await hover(chip('React'));
    await leave(chip('React'));

    expect(el.querySelector('.hl')).toBeNull();
    expect(orbit().classList.contains('paused')).toBe(false);
  });
});
