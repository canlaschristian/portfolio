import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // A button that is pressed before the app has started answers as soon as it has. The page has no
    // `@defer` blocks. Saying so ends the replay there: otherwise Angular goes on listening, and a
    // link that was pressed early never opens again.
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
  ],
};
