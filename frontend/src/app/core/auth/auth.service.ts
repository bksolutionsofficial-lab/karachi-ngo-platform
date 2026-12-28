import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';
import { AuthUser, LoginResponse, PageResponse, SessionInfo } from '../models/api.models';
import { LoginHistoryEntry } from '../models/admin.models';
import { ApiService } from '../services/api.service';
import { AuthStore } from './auth.store';

export interface LoginPayload {
  email: string;
  password: string;
  captchaToken?: string;
}

export interface TwoFactorPayload {
  challengeToken: string;
  code: string;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUri: string;
  recoveryCodes: string[];
}

/**
 * Authentication flows. Every call that returns a token also updates {@link AuthStore} so the UI
 * has a single source of truth.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly restoring = signal(false);

  get isRestoring(): boolean {
    return this.restoring();
  }

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>('/auth/login', payload)
      .pipe(tap((response) => this.handleLoginResponse(response)));
  }

  verifyTwoFactor(payload: TwoFactorPayload): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>('/auth/2fa/login-verify', payload)
      .pipe(tap((response) => this.handleLoginResponse(response)));
  }

  /**
   * Attempts to restore a session from the HttpOnly refresh cookie. Called once on application
   * start; a failure is not an error — it simply means the visitor is anonymous.
   */
  restoreSession(force = false): Observable<boolean> {
    if (!force && this.store.isAuthenticated()) {
      return of(true);
    }
    this.restoring.set(true);
    this.store.setRestoring(true);
    return this.api.post<LoginResponse>('/auth/refresh').pipe(
      tap((response) => this.handleLoginResponse(response)),
      map(() => true),
      catchError(() => {
        this.store.clear();
        return of(false);
      }),
      finalize(() => {
        this.restoring.set(false);
        this.store.setRestoring(false);
      }),
    );
  }

  logout(redirect = true): void {
    this.api.post('/auth/logout').subscribe({
      next: () => this.completeLogout(redirect),
      error: () => this.completeLogout(redirect),
    });
  }

  /** Called by the interceptor when the refresh endpoint itself fails. */
  completeLogout(redirect = true): void {
    this.store.clear();
    if (redirect) {
      void this.router.navigate(['/admin/login'], { queryParams: { reason: 'signed-out' } });
    }
  }

  me(): Observable<AuthUser> {
    return this.api.get<AuthUser>('/auth/me').pipe(tap((user) => this.store.setUser(user)));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/password/change', {
      currentPassword,
      newPassword,
    });
  }

  requestPasswordReset(email: string, captchaToken?: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/password/forgot', { email, captchaToken });
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/password/reset', { token, newPassword });
  }

  acceptInvitation(payload: {
    token: string;
    newPassword: string;
    firstName: string;
    lastName: string;
  }): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/invitation/accept', payload);
  }

  sessions(): Observable<SessionInfo[]> {
    return this.api.get<SessionInfo[]>('/auth/sessions');
  }

  revokeSession(id: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/auth/sessions/${id}`);
  }

  revokeAllSessions(): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/sessions/revoke-all');
  }

  loginHistory(page: number, size: number): Observable<PageResponse<LoginHistoryEntry>> {
    return this.api.get<PageResponse<LoginHistoryEntry>>('/auth/login-history', { page, size });
  }

  beginTwoFactorSetup(): Observable<TwoFactorSetup> {
    return this.api.post<TwoFactorSetup>('/auth/2fa/setup');
  }

  confirmTwoFactor(code: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/2fa/confirm', { code });
  }

  disableTwoFactor(password: string, code: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/auth/2fa/disable', { password, code });
  }

  private handleLoginResponse(response: LoginResponse): void {
    if (response.status === 'TWO_FACTOR_REQUIRED') {
      this.store.setTwoFactorChallenge(response.challengeToken);
      return;
    }
    if (response.accessToken && response.user) {
      this.store.setSession(response.accessToken, response.user);
    }
  }
}
