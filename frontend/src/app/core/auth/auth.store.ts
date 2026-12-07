import { computed, Injectable, signal } from '@angular/core';
import { AuthUser } from '../models/api.models';
import { PermissionCode, RoleCode } from '../models/permission.model';

/**
 * Authentication state as signals.
 *
 * <p>The access token lives only in memory — never in localStorage or sessionStorage — so an XSS
 * payload cannot exfiltrate a long-lived credential. A page reload relies on the HttpOnly refresh
 * cookie to obtain a new access token (`AuthService.restoreSession`).
 *
 * <p>Permissions are used **only** to shape the UI. The API re-checks every request.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly restoringSignal = signal(false);
  private readonly twoFactorChallengeSignal = signal<string | null>(null);

  readonly accessToken = this.accessTokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly restoring = this.restoringSignal.asReadonly();
  readonly twoFactorChallenge = this.twoFactorChallengeSignal.asReadonly();

  readonly isAuthenticated = computed(
    () => this.accessTokenSignal() !== null && this.userSignal() !== null,
  );
  readonly roleCodes = computed(() => this.userSignal()?.roles ?? []);
  readonly permissionCodes = computed(() => this.userSignal()?.permissions ?? []);
  readonly displayName = computed(() => {
    const user = this.userSignal();
    return user ? `${user.firstName} ${user.lastName}`.trim() : '';
  });
  readonly requiresTwoFactorEnrolment = computed(
    () => this.userSignal()?.twoFactorRequired ?? false,
  );
  /** True when an administrator or the system requires a password change before proceeding. */
  readonly mustChangePassword = computed(() => this.userSignal()?.forcePasswordChange ?? false);

  /**
   * True when the signed-in user holds the given permission.
   *
   * <p>Typed as {@link PermissionCode} on purpose: a code that does not exist on the server cannot
   * be passed here without a compile error, which stops the UI from quietly hiding an action from
   * every user (or offering one the API will always reject).
   */
  can(permission: PermissionCode): boolean {
    return this.permissionCodes().includes(permission);
  }

  canAny(...permissions: PermissionCode[]): boolean {
    const held = this.permissionCodes();
    return permissions.some((permission) => held.includes(permission));
  }

  hasRole(role: RoleCode): boolean {
    return this.roleCodes().includes(role);
  }

  setSession(token: string, user: AuthUser): void {
    this.accessTokenSignal.set(token);
    this.userSignal.set(user);
    this.twoFactorChallengeSignal.set(null);
  }

  setAccessToken(token: string): void {
    this.accessTokenSignal.set(token);
  }

  setUser(user: AuthUser): void {
    this.userSignal.set(user);
  }

  setTwoFactorChallenge(token: string | null): void {
    this.twoFactorChallengeSignal.set(token);
  }

  setRestoring(value: boolean): void {
    this.restoringSignal.set(value);
  }

  clear(): void {
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
    this.twoFactorChallengeSignal.set(null);
  }
}
