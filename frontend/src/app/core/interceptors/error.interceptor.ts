import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { ApiError } from '../models/api.models';
import { catchError, throwError } from 'rxjs';

/**
 * Normalises HTTP failures into a consistent `ApiError` and surfaces a toast for errors the user
 * did not initiate deliberately (5xx, offline). Validation (400) and permission (403) errors are
 * left for the calling component to render inline, where the context is clearer.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);

  return next(req).pipe(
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
