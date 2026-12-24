import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { NavigationError, Router, provideRouter, withComponentInputBinding, withNavigationErrorHandler } from '@angular/router';
import { routes } from './app.routes';

/** After a new release the old page files are gone, so a failed page change becomes a full load. */
function loadInFull(error: NavigationError): void {
  console.error(error.error);
  if (inject(Router).navigated) location.assign(error.url);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withNavigationErrorHandler(loadInFull)),
  ],
};
