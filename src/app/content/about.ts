/** The paragraph that lights up word by word as it is scrolled into view. */
export const STORY =
  'Started out checking apps for Google Play. Now I design, build and test them with .NET, Angular and Ionic.';

export interface Trait {
  readonly title: string;
  readonly text: string;
  /** The employers it was learned at, as displayed after "From". */
  readonly from: string;
  /** Which drawn icon to show; the shapes are in IconSprite. */
  readonly icon: 'shield' | 'chat' | 'cycle' | 'spark';
}

/** The "How I work" tiles. */
export const TRAITS: readonly Trait[] = [
  {
    title: 'Quality-minded',
    text: 'From policy reviews to automated tests.',
    from: 'Accenture · Global-health',
    icon: 'shield',
  },
  {
    title: 'Client-facing',
    text: 'Requirements in, clear solutions out.',
    from: 'iRely · B3Advisors',
    icon: 'chat',
  },
  {
    title: 'Agile teamwork',
    text: 'Sprints, stand-ups and code reviews.',
    from: 'iRely',
    icon: 'cycle',
  },
  {
    title: 'AI-assisted development',
    text: 'AI tools such as Claude for research, debugging and docs.',
    from: 'Global-health',
    icon: 'spark',
  },
];
