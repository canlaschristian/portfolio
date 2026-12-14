/**
 * Technologies that have a logo. Each key matches a file at `public/icons/<key>.svg`;
 * the value is the name shown under the logo.
 */
export const TECH = {
  dotnet: '.NET',
  csharp: 'C#',
  aspnet: 'ASP.NET',
  sqlserver: 'SQL Server',
  angular: 'Angular',
  react: 'React',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  ionic: 'Ionic',
  html5: 'HTML5',
  css3: 'CSS3',
  mysql: 'MySQL',
  sqlite: 'SQLite',
  git: 'Git',
  'azure-devops': 'Azure DevOps',
  playwright: 'Playwright',
  claude: 'Claude AI',
} as const;

export type TechKey = keyof typeof TECH;

export function iconUrl(key: TechKey): string {
  return `icons/${key}.svg`;
}

export interface SkillChip {
  readonly label: string;
  /** Logos that light up while this chip is hovered. */
  readonly logos: readonly TechKey[];
}

export interface SkillGroup {
  readonly title: string;
  readonly chips: readonly SkillChip[];
}

export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    title: 'Backend',
    chips: [
      { label: '.NET', logos: ['dotnet'] },
      { label: 'C#', logos: ['csharp'] },
      { label: 'ASP.NET Web API', logos: ['aspnet'] },
      { label: 'SQL Server', logos: ['sqlserver'] },
    ],
  },
  {
    title: 'Frontend',
    chips: [
      { label: 'Angular', logos: ['angular'] },
      { label: 'React', logos: ['react'] },
      { label: 'TypeScript', logos: ['typescript'] },
      { label: 'JavaScript', logos: ['javascript'] },
      { label: 'Ionic', logos: ['ionic'] },
      { label: 'HTML/CSS', logos: ['html5', 'css3'] },
    ],
  },
  {
    title: 'Data & tools',
    chips: [
      { label: 'MySQL', logos: ['mysql'] },
      { label: 'SQLite', logos: ['sqlite'] },
      { label: 'Git', logos: ['git'] },
      { label: 'Azure DevOps', logos: ['azure-devops'] },
      { label: 'Playwright', logos: ['playwright'] },
      { label: 'Claude AI', logos: ['claude'] },
    ],
  },
];

export interface OrbitRing {
  readonly logos: readonly TechKey[];
  /** Where the first logo sits on the ring, in radians, so the rings do not line up. */
  readonly offset: number;
}

/** The logo orbit: one technology in the centre, the rest circling it, innermost ring first. */
export const ORBIT: { readonly core: TechKey; readonly rings: readonly OrbitRing[] } = {
  core: 'dotnet',
  rings: [
    { logos: ['csharp', 'aspnet', 'sqlserver'], offset: 0.9 },
    {
      logos: ['angular', 'react', 'typescript', 'javascript', 'ionic', 'html5', 'css3'],
      offset: 0,
    },
    { logos: ['mysql', 'sqlite', 'git', 'azure-devops', 'playwright', 'claude'], offset: 0.35 },
  ],
};
