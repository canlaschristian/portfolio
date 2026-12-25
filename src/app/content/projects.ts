export interface Project {
  readonly title: string;
  readonly summary: string;
  /** What it is made with, as displayed. `\u00a0` is a space where no line may break. */
  readonly tools: string;
  /** Only for a sample: what it is one of, e.g. "Sample web app". */
  readonly kind?: string;
  /** Only for a real project: where to visit it, as displayed, so without "https://". */
  readonly site?: string;
  /** Somebody else's work that can be seen in its picture, and the page with the licence. */
  readonly credit?: { readonly text: string; readonly url: string };
}

/**
 * Real projects, and samples of what else could stand here. When a sample gives way to a real
 * project, change the text above them as well, in `sections/projects`: it says how many samples
 * there are. There are three projects because the jeepney has three windows for them. What is on
 * its screens is in `ride/projects/screens.ts`, in the same order.
 */
export const PROJECTS: readonly Project[] = [
  {
    title: 'Longhall',
    summary: 'A 3D showroom. Customize your car.',
    tools: 'Angular, .NET, SQL\u00a0Server, Three.js',
    site: 'longhall.dev',
    credit: {
      text: '3D model: Martin\u00a0Trafas, CC\u00a0BY\u00a04.0',
      url: 'https://longhall.dev/credits',
    },
  },
  {
    title: 'Inventory dashboard',
    summary: 'Stock, orders and suppliers together.',
    tools: 'Angular, ASP.NET',
    kind: 'Sample web app',
  },
  {
    title: 'Field service app',
    summary: 'Job lists and maps that work offline.',
    tools: 'Ionic, SQLite',
    kind: 'Sample mobile app',
  },
];
