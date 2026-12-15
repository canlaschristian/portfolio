export interface ServiceOffer {
  readonly title: string;
  readonly summary: string;
  /** What the service includes: three short lines, shown as a ticked list. */
  readonly includes: readonly string[];
  readonly tags: readonly string[];
  /** Which drawn icon to show; the shapes are in IconSprite. */
  readonly icon: 'server' | 'layout' | 'flow';
}

export const SERVICES: readonly ServiceOffer[] = [
  {
    title: 'Backend & APIs',
    summary: 'ASP.NET Web APIs, with the SQL Server queries and tests behind them.',
    includes: [
      'Web APIs in ASP.NET and C#',
      'SQL Server query design and tuning',
      'Unit and integration tests',
    ],
    tags: ['ASP.NET Web API', 'C#', 'SQL Server'],
    icon: 'server',
  },
  {
    title: 'Web & mobile apps',
    summary: 'Angular on the web and Ionic on mobile, built against real APIs.',
    includes: [
      'Angular web apps',
      'Cross-platform mobile apps with Ionic',
      'Front ends wired to live APIs',
    ],
    tags: ['Angular', 'Ionic', 'TypeScript'],
    icon: 'layout',
  },
  {
    title: 'End-to-end delivery',
    summary: 'From requirements and UI/UX to tested releases.',
    includes: [
      'Requirements and solution design',
      'UI/UX before the code',
      'Code reviews and tested releases',
    ],
    tags: ['Azure DevOps', 'Code review', 'Unit & integration tests'],
    icon: 'flow',
  },
];
