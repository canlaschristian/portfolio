export interface ServiceOffer {
  readonly title: string;
  readonly summary: string;
  readonly tags: readonly string[];
  /** Which line icon to draw; the shapes live in the services template. */
  readonly icon: 'server' | 'layout' | 'flow';
}

export const SERVICES: readonly ServiceOffer[] = [
  {
    title: 'Backend & APIs',
    summary: 'Secure, fast APIs and the databases behind them.',
    tags: ['ASP.NET Web API', 'C#', 'SQL Server'],
    icon: 'server',
  },
  {
    title: 'Web apps',
    summary: 'Angular or React frontends that feel instant.',
    tags: ['Angular', 'React', 'TypeScript'],
    icon: 'layout',
  },
  {
    title: 'End-to-end delivery',
    summary: 'From requirements and UI/UX to tested releases.',
    tags: ['Design', 'Build', 'Test'],
    icon: 'flow',
  },
];
