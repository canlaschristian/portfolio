export interface ServiceOffer {
  readonly title: string;
  readonly summary: string;
}

/**
 * What I do, in the order in which the fare travels: from the passenger to the driver, and back.
 * The ride tells it in three steps, so there have to be three.
 */
export const SERVICES: readonly ServiceOffer[] = [
  {
    title: 'Web and mobile apps',
    summary: 'Angular and Ionic, used for mobile apps at iRely.',
  },
  {
    title: 'APIs and databases',
    summary: 'ASP.NET Web APIs and SQL Server, used at iRely.',
  },
  {
    title: 'Whole features',
    summary: 'Analysis, UI/UX, code and tests at Global-health.',
  },
];
