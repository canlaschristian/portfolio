export interface Role {
  /** Years shown beside the timeline, e.g. "2025–26". */
  readonly years: string;
  /** A short name for this step of the path, shown above the title. */
  readonly chapter: string;
  readonly title: string;
  readonly employer: string;
  /** Date range as displayed, e.g. "Jun 2025 – Sep 2026". */
  readonly when: string;
  readonly highlights: readonly string[];
  readonly tags: readonly string[];
}

/** Most recent role first. */
export const EXPERIENCE: readonly Role[] = [
  {
    years: '2025–26',
    chapter: 'End to end',
    title: 'Full-stack Developer',
    employer: 'Global-health',
    when: 'Jun 2025 – Sep 2026',
    highlights: [
      'Shipped features end to end: analysis, UI/UX, code and tests.',
      'Built and optimized full-stack .NET applications.',
      'Used AI tools such as Claude to speed up research, debugging and documentation.',
    ],
    tags: ['.NET', 'C#', 'UI/UX', 'Unit & integration tests', 'Claude AI'],
  },
  {
    years: '2024–25',
    chapter: 'Stepping up',
    title: 'Application Developer',
    employer: 'iRely',
    when: 'Sep 2024 – May 2025',
    highlights: [
      'Owned critical app components across the stack.',
      'Worked with clients on requirements and solutions.',
      'Took part in code reviews and technical decisions.',
    ],
    tags: ['Ionic Angular', 'ASP.NET Web API', 'SQL Server', 'Azure DevOps', 'Jira'],
  },
  {
    years: '2023–24',
    chapter: 'Going full-stack',
    title: 'Junior Application Developer',
    employer: 'iRely',
    when: 'Mar 2023 – Aug 2024',
    highlights: [
      'Built Ionic Angular mobile apps and ASP.NET Web APIs.',
      'Designed and optimized SQL Server queries.',
    ],
    tags: ['Ionic Angular', 'ASP.NET Web API', 'SQL Server'],
  },
  {
    years: '2022–23',
    chapter: 'First builds',
    title: 'Freelance WordPress Developer',
    employer: 'B3Advisors',
    when: 'Jul 2022 – Mar 2023',
    highlights: ['Managed client WordPress sites: pages, content and plugin fixes.'],
    tags: ['WordPress', 'HTML/CSS'],
  },
  {
    years: '2021–22',
    chapter: 'Where it started',
    title: 'Media Review Analyst',
    employer: 'Accenture',
    when: 'Jul 2021 – Apr 2022',
    highlights: ['Reviewed mobile apps for Google Play policy compliance before release.'],
    tags: ['App review', 'Google Play policy'],
  },
];
