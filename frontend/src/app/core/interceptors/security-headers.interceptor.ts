import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Requests JSON explicitly and signals that the caller is an XHR so any intermediary that caches
 * aggressively cannot serve stale authenticated content.
 */
export const securityHeadersInterceptor: HttpInterceptorFn = (req, next) => {
  return next(
    req.clone({
      setHeaders: {
        'X-Requested-With': 'XMLHttpRequest',
        Accept: req.headers.get('Accept') ?? 'application/json',
      },
    }),
  );
};
