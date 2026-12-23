export interface Job {
  /** The year it began. It is painted on the road and leads to the job in the small route map. */
  readonly year: string;
  readonly title: string;
  /** Also the name on the arch over the road. */
  readonly employer: string;
  /** Something about the step itself, said after the employer's name. */
  readonly note?: string;
  /** Date range as displayed, e.g. "Jun 2025 – Sep 2026". */
  readonly when: string;
  /** A short name for this step of the way, shown beside the dates. */
  readonly step: string;
  readonly highlights: readonly string[];
  /** The same in a line or two, for the short version. */
  readonly summary: string;
}

/**
 * The first job comes first, the way the road runs.
 *
 * There have to be five of them, because the ride has a stop, a piece of the load and a place to
 * scroll to for each. When a new job comes, the easy way is to let the oldest one go, or to join two
 * of them, and then to change the words on the load, which are in the same order
 * (`ride/cargo/words.ts`). A sixth stop is a change to the ride itself: `ride/route.ts`,
 * `ride/cargo/pieces.ts`, and `HALTS` and `placeOf` in `shared/places.ts`.
 */
export const EXPERIENCE: readonly Job[] = [
  {
    year: '2021',
    title: 'Media Review Analyst',
    employer: 'Accenture',
    when: 'Jul 2021 – Apr 2022',
    step: 'Where it started',
    highlights: ['Checked mobile apps against Google Play policy before release.'],
    summary: 'Checked mobile apps against Google Play policy before release.',
  },
  {
    year: '2022',
    title: 'Freelance WordPress Developer',
    employer: 'B3Advisors',
    when: 'Jul 2022 – Mar 2023',
    step: 'First builds',
    highlights: ['Managed client WordPress sites: pages, content and plugin fixes.'],
    summary: 'Client sites: pages, content and plugin fixes.',
  },
  {
    year: '2023',
    title: 'Junior Application Developer',
    employer: 'iRely',
    when: 'Mar 2023 – Aug 2024',
    step: 'Going full-stack',
    highlights: [
      'Built Ionic Angular mobile apps and ASP.NET Web APIs.',
      'Designed and optimized SQL Server queries.',
    ],
    summary: 'Ionic Angular mobile apps, ASP.NET Web APIs, SQL Server queries.',
  },
  {
    year: '2024',
    title: 'Application Developer',
    employer: 'iRely',
    note: 'up from junior after 18 months',
    when: 'Sep 2024 – May 2025',
    step: 'Stepping up',
    highlights: [
      'Owned critical app components.',
      'Worked with clients on requirements.',
      'Took part in code reviews.',
    ],
    summary:
      'Up from junior after 18 months. Critical components, client requirements, code reviews.',
  },
  {
    year: '2025',
    title: 'Full-stack Developer',
    employer: 'Global-health',
    when: 'Jun 2025 – Sep 2026',
    step: 'End to end',
    highlights: [
      'Shipped .NET features end to end: analysis, UI/UX, code and tests.',
      'Used AI tools such as Claude for research, debugging and docs.',
    ],
    summary: '.NET features end to end: analysis, UI/UX, code and tests.',
  },
];
