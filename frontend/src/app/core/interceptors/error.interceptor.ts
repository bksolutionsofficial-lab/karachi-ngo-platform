import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { ApiError } from '../models/api.models';
import { catchError, retry, throwError, timer } from 'rxjs';

/**
 * Normalises HTTP failures into a consistent `ApiError` and surfaces a toast for errors the user
 * did not initiate deliberately (5xx, offline). Validation (400) and permission (403) errors are
 * left for the calling component to render inline, where the context is clearer.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);

  const publicRead = req.method === 'GET' && /\/api\/v1\/public\//.test(req.url);
  return next(req).pipe(
    retry({
      count: publicRead ? 1 : 0,
      delay: (error: unknown) => {
        // Read-only, transient failures only. Never retry writes or rate-limited requests.
        if (error instanceof HttpErrorResponse && [0, 502, 503, 504].includes(error.status))
          return timer(800);
        return throwError(() => error);
      },
    }),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const apiError = toApiError(error);
        if (apiError.status === 0) {
          toasts.error('Cannot reach the server', 'Check your connection and try again.');
        } else if (apiError.status >= 500) {
          toasts.error('Something went wrong', apiError.message);
        } else if (apiError.status === 429) {
          toasts.warning('Too many requests', apiError.message);
        }
        return throwError(() => apiError);
      }
      return throwError(() => error);
    }),
  );
};

function toApiError(error: HttpErrorResponse): ApiError {
  const body = error.error;
  if (body && typeof body === 'object' && 'message' in body) {
    return body as ApiError;
  }
  return {
    timestamp: new Date().toISOString(),
    status: error.status,
    error: error.status === 0 ? 'NETWORK_ERROR' : 'UNKNOWN_ERROR',
    message:
      error.status === 0
        ? 'The server could not be reached.'
        : `Request failed with status ${error.status}.`,
    path: error.url ?? '',
  };
}
