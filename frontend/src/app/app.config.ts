import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  inject,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { TitleStrategy } from '@angular/router';
import { catchError, map, of, tap } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { securityHeadersInterceptor } from './core/interceptors/security-headers.interceptor';
import { AuthService } from './core/auth/auth.service';
import { SettingsService } from './core/services/settings.service';
import { ThemeService } from './core/services/theme.service';
import { PageTitleStrategy } from './core/services/page-title.strategy';

/**
 * Application bootstrap.
 *
 * Initialisation order matters:
 *  1. Load public settings (branding, contact details) — a failure must not block the app, so it
 *     falls back to built-in defaults and the site remains usable.
 *  2. Instantiate ThemeService so CSS variables reflect the branding from step 1.
 *  3. Attempt a silent session restore from the HttpOnly refresh cookie.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withRouterConfig({ onSameUrlNavigation: 'reload', paramsInheritanceStrategy: 'always' }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        securityHeadersInterceptor,
        loadingInterceptor,
        authInterceptor,
        errorInterceptor,
      ]),
    ),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    provideAppInitializer(() => {
      const settings = inject(SettingsService);
      const theme = inject(ThemeService);
      const auth = inject(AuthService);
      // Referenced so the theme effect is registered before the first render.
      void theme;
      return settings.loadPublic().pipe(
        catchError(() => of(null)),
        // Restore after settings so the theme is applied before any authenticated screen renders.
        tap(() => auth.restoreSession().subscribe({ error: () => undefined })),
        map(() => undefined),
      );
    }),
  ],
};
