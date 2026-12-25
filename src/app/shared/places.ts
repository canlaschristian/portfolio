/*
 * The page has two shapes: the plain page, where every job and project has a card of its own, and
 * the ride, where a section stays on the screen while you scroll through it. A place means the
 * same in both, so nobody loses theirs when the ride starts, when a phone is turned or when a
 * window changes its size.
 */

/** The ids of the sections, in the order of the page. */
export const SECTIONS = ['top', 'work', 'tools', 'experience', 'projects', 'contact'] as const;

export type SectionId = (typeof SECTIONS)[number];

/** The section, how far through it, and how far into the change to the next one: 0 to 1 each. */
export type Place = readonly [section: number, through: number, change: number];

const EXPERIENCE_SECTION = SECTIONS.indexOf('experience');
const PROJECTS_SECTION = SECTIONS.indexOf('projects');

/** The finished pictures of the ride: how far through each section they are. */
export const HALTS: readonly (readonly number[])[] = [
  [0],
  // The three services.
  [0.06, 0.5, 1],
  [1],
  // The opening card, then the five jobs.
  [0, 0.09, 0.285, 0.5, 0.715, 0.93],
  // The whole window side, then the three projects.
  [0.05, 0.32, 0.58, 0.92],
  [0],
];

/** What shows the same on the plain page: one element for each of those pictures. */
export const PARTS: readonly string[] = [
  '#top .copy',
  '.beats li',
  '#tools .copy',
  '.intro, .job',
  '#projects .copy, .project',
  '#contact .copy',
];

/** Which of its finished pictures a section opens with: on a wide screen Experience shows its first job at once. */
export function firstHalt(section: number, wide: boolean): number {
  return section === EXPERIENCE_SECTION && wide ? 1 : 0;
}

/**
 * Where a link leads: always to a finished picture. `id`: a section, or a card in one of them, such
 * as `job-2` or `project-1`.
 */
export function placeOf(id: string, wide: boolean): Place {
  const card = /^(job|project)-([1-9])$/.exec(id);
  if (card) {
    const cards = card[1] === 'job' ? EXPERIENCE_SECTION : PROJECTS_SECTION;
    const halt = HALTS[cards][Number(card[2])];
    return halt === undefined ? [0, 0, 0] : [cards, halt, 0];
  }
  const section = Math.max(
    0,
    SECTIONS.findIndex((known) => known === id),
  );
  return [section, HALTS[section][firstHalt(section, wide)], 0];
}

/** Which of its finished pictures a section is nearest to. */
export function nearestHalt(section: number, through: number): number {
  const halts = HALTS[section];
  return halts.reduce(
    (best, halt, i) => (Math.abs(halt - through) < Math.abs(halts[best] - through) ? i : best),
    0,
  );
}

/** The finished picture before or after a change from one section to the next, whichever is nearer. */
export function outOfChange(place: Place): Place {
  const [section, , change] = place;
  if (!change) {
    return place;
  }
  return change < 0.5
    ? [section, HALTS[section][HALTS[section].length - 1], 0]
    : [section + 1, HALTS[section + 1][0], 0];
}

/** The place that was left in an entry of the browser's history, or `null` if there is none. */
export function placeIn(state: unknown): Place | null {
  const kept = (state as { place?: unknown } | null)?.place;
  if (!Array.isArray(kept) || kept.length !== 3 || !kept.every((part) => Number.isFinite(part))) {
    return null;
  }
  const [section, through, change] = kept as [number, number, number];
  return SECTIONS[section] ? [section, through, change] : null;
}
