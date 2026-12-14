export interface Role {
  readonly title: string;
  /** Date range as displayed, e.g. "Jun 2025 — Sep 2026". */
  readonly when: string;
  readonly highlights: readonly string[];
}

export interface Employer {
  /** Short unique id used for the tab and panel element ids. */
  readonly id: string;
  readonly name: string;
  /** Years shown next to the tab, e.g. "2025–26". */
  readonly years: string;
  /** Most recent role first. */
  readonly roles: readonly Role[];
  readonly tags: readonly string[];
}

/** Most recent employer first. */
export const EXPERIENCE: readonly Employer[] = [
  {
    id: 'gh',
    name: 'Global-health',
    years: '2025–26',
    roles: [
      {
        title: 'Full-stack Developer',
        when: 'Jun 2025 — Sep 2026',
        highlights: [
          'Shipped features end to end: analysis, UI/UX, code and tests.',
          'Built and optimized full-stack .NET applications.',
          'Used Claude and LLMs for research, debugging and docs.',
        ],
      },
    ],
    tags: ['.NET', 'C#', 'UI/UX', 'Unit & integration tests', 'Claude AI'],
  },
  {
    id: 'ir',
    name: 'iRely',
    years: '2023–25',
    roles: [
      {
        title: 'Application Developer',
        when: 'Sep 2024 — May 2025',
        highlights: [
          'Owned critical app components across the stack.',
          'Worked with clients on requirements and solutions.',
          'Took part in code reviews and technical decisions.',
        ],
      },
      {
        title: 'Junior Application Developer',
        when: 'Mar 2023 — Aug 2024',
        highlights: [
          'Built Ionic Angular mobile apps and ASP.NET Web APIs.',
          'Designed and optimized MS SQL queries.',
        ],
      },
    ],
    tags: ['Ionic Angular', 'ASP.NET Web API', 'MS SQL', 'Azure DevOps', 'Jira'],
  },
  {
    id: 'b3',
    name: 'B3Advisors',
    years: '2022–23',
    roles: [
      {
        title: 'Freelance WordPress Developer',
        when: 'Jul 2022 — Mar 2023',
        highlights: ['Managed client WordPress sites: pages, content and plugin fixes.'],
      },
    ],
    tags: ['WordPress', 'HTML/CSS'],
  },
  {
    id: 'ac',
    name: 'Accenture',
    years: '2021–22',
    roles: [
      {
        title: 'Media Review Analyst',
        when: 'Jul 2021 — Apr 2022',
        highlights: ['Reviewed mobile apps for Google Play policy compliance before release.'],
      },
    ],
    tags: ['App review', 'Google Play policy'],
  },
];
