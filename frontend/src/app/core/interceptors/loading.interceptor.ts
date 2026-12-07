import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

/** Opt out of the global progress bar for silent background calls. */
export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  if (req.context.get(SKIP_LOADING)) {
    return next(req);
  }
  loading.start();
  return next(req).pipe(finalize(() => loading.stop()));
};
