import type { Place } from '../shared/places';
import { clamp } from './maths';
import { calm, wide } from './media';
import { STOPS, nearestStop } from './route';

/*
 * Where we are in the ride. Everything here follows from a scroll position, so the picture plays
 * backwards as well as forwards, and jumping to a place gives the same picture as scrolling there.
 * Mostly that is the position that the picture shows, but the page can be asked about as well.
 */

export interface SectionBox {
  /** Where the section begins on the page. */
  readonly top: number;
  /** How far it scrolls while its text stands still. */
  readonly hold: number;
}

/** The jeepney on the loading screen, and the road under it. */
export interface Drawing {
  /** The point of it where the live jeepney has its middle, on the road. */
  readonly x: number;
  readonly ground: number;
  /** Pixels to the metre. */
  readonly scale: number;
}

/** What was measured last, in pixels. */
export const layout = {
  width: 0,
  /** The height that the text is laid out in. */
  height: 0,
  /** The height once a phone has hidden its address bar. */
  tallHeight: 0,
  sections: [] as readonly SectionBox[],
  /** What the loading screen showed, if the page was still behind it. */
  drawing: null as Drawing | null,
  /** The scroll position of the page. */
  page: 0,
  /** The scroll position that the picture shows: it follows the page, see `keep-up.ts`. */
  scroll: 0,
};

/** Brings the picture to a scroll position at once, together with the page. */
export function cutTo(position: number): void {
  layout.page = layout.scroll = position;
}

/** How far section `i` has been scrolled through while it is held on the screen. */
export function scrolledThrough(i: number, position = layout.scroll): number {
  const { top, hold } = layout.sections[i];
  return hold > 1 ? clamp((position - top) / hold) : +(position >= top);
}

/** How far section `i` has been scrolled out of the screen by the next one. */
export function scrolledPast(i: number, position = layout.scroll): number {
  const { top, hold } = layout.sections[i];
  const end = top + hold;
  return clamp((position - end) / (layout.sections[i + 1].top - end));
}

/** With reduced motion each section jumps between a few fixed poses. */
const POSES: readonly ((v: number) => number)[] = [
  (v) => v,
  (v) => (v < 0.22 ? 0.06 : v < 0.6 ? 0.5 : 1),
  () => changeOf(1),
  (v) => STOPS[nearestStop(v)].scroll,
  (v) => {
    if (wide.matches) {
      return v < 0.3 ? 0.05 : 1;
    }
    return [0.05, 0.32, 0.58, 0.9][v < 0.18 ? 0 : v < 0.45 ? 1 : v < 0.72 ? 2 : 3];
  },
  () => 1,
];

/** How far through section `i` the picture is, 0 to 1. */
export function through(i: number, position = layout.scroll): number {
  if (!calm.matches) {
    return scrolledThrough(i, position);
  }
  return i && !changeOf(i - 1, position) ? 0 : POSES[i](scrolledThrough(i, position));
}

/** How far the picture has changed from section `i` into the next one, 0 to 1. */
export function changeOf(i: number, position = layout.scroll): number {
  const past = scrolledPast(i, position);
  return calm.matches ? Math.round(past) : past;
}

/** The scroll position of a moment: section, how far through it, how far into the change to the next. */
export function positionOf(i: number, held = 0, change = 0): number {
  const { top, hold } = layout.sections[i];
  const rest = change ? (layout.sections[i + 1].top - top - hold) * change : 0;
  return top + hold * held + rest;
}

/** The place that a scroll position shows: the way back from `positionOf`. */
export function placeAt(position: number): Place {
  const { sections } = layout;
  const reached = sections.filter(({ top }) => top <= position + 2).length;
  const i = Math.max(0, reached - 1);
  const { top, hold } = sections[i];
  const past = position - top - hold;
  return [
    i,
    hold > 1 ? clamp((position - top) / hold) : 0,
    i < sections.length - 1 ? clamp(past / (sections[i + 1].top - top - hold)) : 0,
  ];
}
