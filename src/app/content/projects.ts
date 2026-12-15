export interface Project {
  readonly title: string;
  readonly summary: string;
  /** Short category shown in the card corner, e.g. "Web app". */
  readonly kind: string;
  readonly tags: readonly string[];
  /** Which drawn illustration to show; see ProjectVisual. */
  readonly visual: 'dashboard' | 'calendar' | 'phone';
  /** The featured project gets the large card. */
  readonly featured?: boolean;
  /** Marks placeholder work with a "Sample" badge. */
  readonly sample?: boolean;
  /** Where the card links to. Leave out until there is something to show. */
  readonly url?: string;
}

/** Placeholders for layout. Replace them with real projects and drop `sample`. */
export const PROJECTS: readonly Project[] = [
  {
    title: 'Inventory & Orders Dashboard',
    summary: 'Stock, orders and suppliers in one real-time view.',
    kind: 'Web app',
    tags: ['ASP.NET Web API', 'Angular', 'SQL Server'],
    visual: 'dashboard',
    featured: true,
    sample: true,
  },
  {
    title: 'Client Booking Portal',
    summary: 'Online scheduling with reminders and an admin view.',
    kind: 'Web app',
    tags: ['Angular', 'ASP.NET', 'SQL Server'],
    visual: 'calendar',
    sample: true,
  },
  {
    title: 'Field Service App',
    summary: 'Offline-ready job tracking for teams on the move.',
    kind: 'Mobile',
    tags: ['Ionic', 'Angular', 'SQLite'],
    visual: 'phone',
    sample: true,
  },
];
