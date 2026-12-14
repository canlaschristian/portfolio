import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { intersect } from '../../testing/fake-intersection-observer';
import { Section, SectionTracker } from './section-tracker';

@Component({
  imports: [Section],
  template: `
    <section id="top" appSection></section>
    <section id="work" appSection></section>
  `,
})
class Host {}

describe('SectionTracker', () => {
  let fixture: ComponentFixture<Host>;
  let tracker: SectionTracker;
  let top: HTMLElement;
  let work: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    tracker = TestBed.inject(SectionTracker);
    top = fixture.nativeElement.querySelector('#top');
    work = fixture.nativeElement.querySelector('#work');
  });

  it('has no active section before any reaches the middle of the screen', () => {
    expect(tracker.active()).toBeNull();
  });

  it('makes a section active when it reaches the middle of the screen', () => {
    intersect(work);

    expect(tracker.active()).toBe('work');
  });

  it('switches to the section that takes over', () => {
    intersect(top);
    intersect(work);

    expect(tracker.active()).toBe('work');
  });

  it('keeps the last section active while it scrolls away', () => {
    intersect(top);
    intersect(top, false);

    expect(tracker.active()).toBe('top');
  });

  it('finds a section element by its id', () => {
    expect(tracker.element('work')).toBe(work);
  });

  it('knows nothing about ids that were never registered', () => {
    expect(tracker.element('missing')).toBeUndefined();
  });

  it('forgets a section when it leaves the page', () => {
    fixture.destroy();

    expect(tracker.element('work')).toBeUndefined();
  });

  it('stops reacting to a section that left the page', () => {
    intersect(top);
    fixture.destroy();
    intersect(work);

    expect(tracker.active()).toBe('top');
  });
});
