import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { intersect } from '../../testing/fake-intersection-observer';
import { Reveal } from './reveal';

@Component({
  imports: [Reveal],
  template: `
    <p id="plain" appReveal>plain</p>
    <p id="delayed" [appReveal]="120">delayed</p>
  `,
})
class Host {}

describe('Reveal', () => {
  let fixture: ComponentFixture<Host>;
  let plain: HTMLElement;
  let delayed: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    plain = fixture.nativeElement.querySelector('#plain');
    delayed = fixture.nativeElement.querySelector('#delayed');
  });

  it('starts hidden so the element can animate in', () => {
    expect(plain.classList.contains('rv')).toBe(true);
    expect(plain.classList.contains('in')).toBe(false);
  });

  it('reveals the element once it scrolls into view', async () => {
    intersect(plain);
    await fixture.whenStable();

    expect(plain.classList.contains('in')).toBe(true);
  });

  it('leaves the other elements hidden until they scroll into view themselves', async () => {
    intersect(plain);
    await fixture.whenStable();

    expect(delayed.classList.contains('in')).toBe(false);
  });

  it('ignores a report that the element is still out of view', async () => {
    intersect(plain, false);
    await fixture.whenStable();

    expect(plain.classList.contains('in')).toBe(false);
  });

  it('stays revealed after scrolling out of view again', async () => {
    intersect(plain);
    intersect(plain, false);
    await fixture.whenStable();

    expect(plain.classList.contains('in')).toBe(true);
  });

  it('staggers the animation by the given delay', () => {
    expect(delayed.style.getPropertyValue('--d')).toBe('120ms');
  });

  it('sets no delay when none is given', () => {
    expect(plain.style.getPropertyValue('--d')).toBe('');
  });
});
