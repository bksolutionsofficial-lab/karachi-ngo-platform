import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/**
 * Requests JSON explicitly and signals that the caller is an XHR so any intermediary that caches
 * aggressively cannot serve stale authenticated content.
 */
export const securityHeadersInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl + "/") || req.url.startsWith(environment.apiBaseUrl + "/public/")) return next(req);
  return next(
    req.clone({
      setHeaders: {
        'X-Requested-With': 'XMLHttpRequest',
        Accept: req.headers.get('Accept') ?? 'application/json',
      },
    }),
  );
};
