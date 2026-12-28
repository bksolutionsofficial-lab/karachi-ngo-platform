import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AuthStore } from '../auth/auth.store';
import { PermissionCode } from '../models/permission.model';

/**
 * Requires an authenticated session. On a hard page load the in-memory token is gone, so the
 * guard first attempts a silent refresh from the HttpOnly cookie before deciding.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);

  if (store.isAuthenticated()) {
    return true;
  }
  return auth.restoreSession().pipe(
    map((ok) =>
      ok
        ? true
        : router.createUrlTree(['/admin/login'], {
            queryParams: { returnUrl: state.url, reason: 'sign-in-required' },
          }),
    ),
  );
};

/** Recovery remains reachable while restricted admin routes are blocked server-side. */
export const accountSetupGuard: CanActivateFn = (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (state.url.split('?')[0] === '/admin/profile') return true;
  if (store.mustChangePassword() || store.requiresTwoFactorEnrolment()) {
    return router.createUrlTree(['/admin/profile'], {
      queryParams: { forceChange: store.mustChangePassword() ? '1' : undefined },
    });
  }
  return true;
};

/**
 * Requires at least one permission. This is a UX gate only: the backend enforces the same
 * permission on every endpoint, so bypassing this guard grants no data access.
 */
export const permissionGuard: (...permissions: PermissionCode[]) => CanActivateFn =
  (...permissions) =>
  () => {
    const store = inject(AuthStore);
    const router = inject(Router);
    if (permissions.length === 0 || store.canAny(...permissions)) {
      return true;
    }
    return router.createUrlTree(['/admin/access-denied'], {
      queryParams: { need: permissions.join(',') },
    });
  };

/** Redirects already-authenticated users away from the login screen. */
export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  return store.isAuthenticated() ? router.createUrlTree(['/admin']) : true;
};
