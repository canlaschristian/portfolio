import { ApplicationConfig, DOCUMENT, inject, mergeApplicationConfig } from '@angular/core';
import { BEFORE_APP_SERIALIZED } from '@angular/platform-server';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { fitGiantWords } from './shared/giant-words';

/**
 * Copies `fitGiantWords` into the finished page, below everything that it measures. So the giant
 * words have their size from the first picture on, long before the app has been downloaded, and
 * fill the board again as soon as the real letters have taken the place of the stand-ins.
 */
function fitWordsAtOnce(): () => void {
  const document = inject(DOCUMENT);
  return () => {
    const script = document.createElement('script');
    script.textContent = `{ const fit = ${fitGiantWords}; fit(); document.fonts.ready.then(fit); }`;
    document.body.appendChild(script);
  };
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: BEFORE_APP_SERIALIZED, useFactory: fitWordsAtOnce, multi: true },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
