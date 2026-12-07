import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AuthService, TwoFactorSetup } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { SessionInfo } from '../../../core/models/api.models';
import { LoginHistoryEntry } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import {
  passwordMatchValidator,
  strongPasswordValidator,
} from '../../../shared/validators/password.validators';

/**
 * Self-service profile and account security.
 *
 * Responsibilities kept together deliberately, because they share one mental model:
 *  - change my password (requires the current password — re-authentication for a sensitive action)
 *  - manage two-factor authentication (enrol with a TOTP secret, or disable with password + code)
 *  - review and revoke my own sessions
 *  - read my own sign-in history and the permissions my roles grant
 */
@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    BadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly busy = signal<string | null>(null);
  protected readonly sessions = signal<SessionInfo[]>([]);
  protected readonly sessionsLoading = signal(true);
  protected readonly history = signal<LoginHistoryEntry[]>([]);
  protected readonly historyLoading = signal(true);

  protected readonly twoFactorSetup = signal<TwoFactorSetup | null>(null);
  protected readonly confirmingTwoFactor = signal(false);
  protected readonly recoveryCodes = signal<string[] | null>(null);

  protected readonly forceChange = signal(false);

  protected readonly user = this.store.user;
  protected readonly permissionCount = computed(() => this.store.permissionCodes().length);

  protected readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, strongPasswordValidator()]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator('newPassword', 'confirmPassword') },
  );

  protected readonly twoFactorForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(8)]],
  });

  protected readonly disableForm = this.fb.nonNullable.group({
    password: ['', [Validators.required]],
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(8)]],
  });

  constructor() {
    this.forceChange.set(this.route.snapshot.queryParamMap.get('forceChange') === '1');
    this.loadSessions();
    this.loadHistory();
  }

  // ---------------------------------------------------------------- password
  protected changePassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) {
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.busy.set('password');
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.busy.set(null);
        this.passwordForm.reset();
        this.forceChange.set(false);
        this.toast.success(
          'Password changed',
          'Other sessions were signed out. Sign in again on your other devices.',
        );
        this.loadSessions();
        this.auth.me().subscribe({ error: () => undefined });
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        if (error.status === 400) {
          this.passwordForm.controls.currentPassword.setErrors({
            server: error.message || 'The current password is not correct.',
          });
          return;
        }
        this.toast.error('Password change failed', error.message);
      },
    });
  }

  // ---------------------------------------------------------------- 2FA enrolment
  protected beginTwoFactor(): void {
    this.busy.set('2fa-start');
    this.auth.beginTwoFactorSetup().subscribe({
      next: (setup) => {
        this.busy.set(null);
        this.twoFactorSetup.set(setup);
        this.recoveryCodes.set(null);
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Could not start 2FA setup', error.message);
      },
    });
  }

  protected confirmTwoFactor(): void {
    this.twoFactorForm.markAllAsTouched();
    if (this.twoFactorForm.invalid) {
      return;
    }
    this.busy.set('2fa-confirm');
    this.auth.confirmTwoFactor(this.twoFactorForm.getRawValue().code.trim()).subscribe({
      next: () => {
        this.busy.set(null);
        this.confirmingTwoFactor.set(false);
        const setup = this.twoFactorSetup();
        this.recoveryCodes.set(setup?.recoveryCodes ?? []);
        this.twoFactorSetup.set(null);
        this.twoFactorForm.reset();
        this.auth.me().subscribe({ error: () => undefined });
        this.toast.success('Two-factor enabled', 'Store your recovery codes somewhere safe.');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.twoFactorForm.controls.code.setErrors({
          server:
            error.message || 'That code was not accepted. Check your device clock and try again.',
        });
      },
    });
  }

  protected cancelTwoFactorSetup(): void {
    this.twoFactorSetup.set(null);
    this.twoFactorForm.reset();
  }

  protected async disableTwoFactor(): Promise<void> {
    this.disableForm.markAllAsTouched();
    if (this.disableForm.invalid) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: 'Turn off two-factor authentication?',
      message:
        'Your account will be protected by a password alone. This significantly lowers your account security.',
      confirmLabel: 'Disable 2FA',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    const { password, code } = this.disableForm.getRawValue();
    this.busy.set('2fa-disable');
    this.auth.disableTwoFactor(password, code.trim()).subscribe({
      next: () => {
        this.busy.set(null);
        this.disableForm.reset();
        this.auth.me().subscribe({ error: () => undefined });
        this.toast.success('Two-factor disabled');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Could not disable 2FA', error.message);
      },
    });
  }

  // ---------------------------------------------------------------- sessions
  protected revokeSession(session: SessionInfo): void {
    this.busy.set(`session-${session.id}`);
    this.auth.revokeSession(session.id).subscribe({
      next: () => {
        this.busy.set(null);
        this.sessions.update((sessions) => sessions.filter((entry) => entry.id !== session.id));
        this.toast.success('Session ended');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Could not end the session', error.message);
      },
    });
  }

  protected async revokeAll(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Sign out of all devices?',
      message: 'Every session, including this one, will end. You will be asked to sign in again.',
      confirmLabel: 'Sign out everywhere',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.busy.set('revoke-all');
    this.auth.revokeAllSessions().subscribe({
      next: () => {
        this.busy.set(null);
        this.auth.completeLogout();
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Could not sign out everywhere', error.message);
      },
    });
  }

  protected copyRecoveryCodes(): void {
    const codes = this.recoveryCodes();
    if (!codes) {
      return;
    }
    void navigator.clipboard
      .writeText(codes.join('\n'))
      .then(() => this.toast.success('Recovery codes copied'))
      .catch(() => this.toast.warning('Copy failed', 'Select and copy the codes manually.'));
  }

  protected dismissRecoveryCodes(): void {
    this.recoveryCodes.set(null);
  }

  private loadSessions(): void {
    this.sessionsLoading.set(true);
    this.auth
      .sessions()
      .pipe(catchError(() => of([] as SessionInfo[])))
      .subscribe((sessions) => {
        this.sessions.set(sessions);
        this.sessionsLoading.set(false);
      });
  }

  private loadHistory(): void {
    this.historyLoading.set(true);
    this.auth
      .loginHistory(0, 20)
      .pipe(catchError(() => of(null)))
      .subscribe((page) => {
        this.history.set(page?.content ?? []);
        this.historyLoading.set(false);
      });
  }
}
