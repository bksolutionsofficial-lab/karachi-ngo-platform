import {
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { AuthStore } from '../auth/auth.store';

/**
 * Attaches the in-memory access token and transparently refreshes it on 401.
 *
 * Design notes:
 *  - The refresh call itself is never retried (avoids loops).
 *  - Concurrent 401s share a single refresh via a subject so the API is not hammered.
 *  - When refresh fails, the session is cleared and the user is sent to the login screen with a
 *    `reason=expired` flag so the UI can explain what happened.
 */
let refreshInFlight: Observable<boolean> | null = null;
const REFRESH_URL = '/auth/refresh';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!isApiRequest(req) || req.url.startsWith(environment.apiBaseUrl + "/public/")) {
    return next(req);
  }

  const token = store.accessToken();
  const authorized = token ? withBearer(req, token) : req;
  const withCsrf = withCsrfHeader(authorized);

  return next(withCsrf).pipe(
    catchError((error: unknown) => {
      if (!error || typeof error !== 'object' || !('status' in error) || error.status !== 401) {
        return throwError(() => error);
      }
      const requestPath = req.url.replace(environment.apiBaseUrl, '');
      if (requestPath.endsWith(REFRESH_URL) || (requestPath.startsWith('/auth/') && req.method !== 'GET') || !token) {
        return throwError(() => error);
      }
      return handleUnauthorized(withCsrf, next, store, auth, router);
    }),
  );
};

function handleUnauthorized(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  store: AuthStore,
  auth: AuthService,
  router: Router,
): Observable<HttpEvent<unknown>> {
  if (!refreshInFlight) {
    refreshInFlight = auth.restoreSession(true).pipe(
      finalize(() => { refreshInFlight = null; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }
  return refreshInFlight.pipe(
    switchMap((ok) => {
      const newToken = store.accessToken();
      if (!ok || !newToken) {
        auth.completeLogout(false);
        void router.navigate(['/admin/login'], { queryParams: { reason: 'expired' } });
        return throwError(() => new Error('Session expired'));
      }
      return next(withBearer(req, newToken));
    }),
  );
}

function withBearer(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/**
 * Adds the CSRF header when the API is same-site and has issued a readable XSRF cookie. On a
 * cross-site deployment the cookie is unreadable by design and the backend uses Origin
 * verification instead, so no header is needed.
 */
function withCsrfHeader(req: HttpRequest<unknown>): HttpRequest<unknown> {
  const token = readCookie('XSRF-TOKEN');
  if (!token) {
    return req;
  }
  return req.clone({ setHeaders: { 'X-XSRF-TOKEN': token } });
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  try { return match ? decodeURIComponent(match[2]) : null; } catch { return null; }
}

function isApiRequest(req: HttpRequest<unknown>): boolean {
  return req.url.startsWith(environment.apiBaseUrl + "/");
}
