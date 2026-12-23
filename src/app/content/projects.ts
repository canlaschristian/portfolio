export interface Project {
  readonly title: string;
  readonly summary: string;
  /** What it is, e.g. "Web app". */
  readonly kind: string;
  /** What it is made with, as displayed. */
  readonly tools: string;
}

/**
 * Samples of what could stand here. Replace them with real projects; the heading in
 * `sections/projects` says that they are samples, so change that as well. There are three
 * because the jeepney has three windows for them; the pictures on its screens are painted in
 * `ride/projects/screens.ts`, in the same order.
 */
export const PROJECTS: readonly Project[] = [
  {
    title: 'Inventory dashboard',
    summary: 'Stock, orders and suppliers together.',
    kind: 'Sample web app',
    tools: 'Angular, ASP.NET',
  },
  {
    title: 'Client booking portal',
    summary: 'Online booking, with reminders.',
    kind: 'Sample web app',
    tools: 'Angular, ASP.NET',
  },
  {
    title: 'Field service app',
    summary: 'Job lists and maps that work offline.',
    kind: 'Sample mobile app',
    tools: 'Ionic, SQLite',
  },
];
