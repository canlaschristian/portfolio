import { ApplicationConfig, DOCUMENT, inject, mergeApplicationConfig } from '@angular/core';
import { BEFORE_APP_SERIALIZED } from '@angular/platform-server';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { prepareAtOnce } from './shared/prepare-at-once';

function finishPage(): () => void {
  const document = inject(DOCUMENT);
  return () => prepareAtOnce(document);
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: BEFORE_APP_SERIALIZED, useFactory: finishPage, multi: true },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
