import { environment } from '../../../environments/environment';
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';
import { SettingsService } from '../../core/services/settings.service';
import { AuthShellComponent } from '../shared/auth-shell.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { AlertComponent } from '../../shared/components/alert/alert.component';
import { CaptchaComponent } from '../../shared/components/captcha/captcha.component';
import { ApiError } from '../../core/models/api.models';
import { IconComponent } from '../../shared/components/icon/icon.component';

const REASON_MESSAGES: Record<string, string> = {
  expired: 'Your session expired. Please sign in again.',
  'signed-out': 'You have been signed out.',
  'sign-in-required': 'Please sign in to continue.',
  'password-reset': 'Your password has been changed. Sign in with your new password.',
};

/**
 * Staff sign-in.
 *
 * <p>Security notes that drive the code here:
 *  - The password is never stored or logged; the form is reset on success.
 *  - CAPTCHA is required only when the backend has it enabled — the widget is server-verified.
 *  - A successful login either lands on the dashboard or routes to the 2FA challenge; the access
 *    token is held in memory only by AuthStore, the refresh token lives in an HttpOnly cookie.
 *  - The error message is deliberately uniform for unknown-email vs wrong-password so the form
 *    cannot be used to enumerate staff accounts.
 */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShellComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    CaptchaComponent,
    IconComponent,
  ],
  template: `
    <app-auth-shell
      heading="Staff sign in"
      subheading="Use the credentials issued to you by an administrator."
      [siteName]="settingsService.siteName()"
      [logoUrl]="settingsService.settings().logoUrl"
    >
      @if (reasonMessage()) {
        <app-alert [tone]="reasonTone()">{{ reasonMessage() }}</app-alert>
      }

      @if (error()) {
        <app-alert tone="danger" title="Sign-in failed">{{ error() }}</app-alert>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-form-field label="Email address" inputId="login-email" [required]="true">
          <input
            id="login-email"
            type="email"
            formControlName="email"
            autocomplete="username"
            inputmode="email"
            placeholder="you@organisation.org"
            [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched"
          />
        </app-form-field>

        <app-form-field label="Password" inputId="login-password" [required]="true">
          <div class="password-wrap">
            <input
              id="login-password"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              placeholder="Your password"
              [attr.aria-invalid]="form.controls.password.invalid && form.controls.password.touched"
            />
            <button
              type="button"
              class="password-toggle"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
              [attr.aria-pressed]="showPassword()"
              (click)="showPassword.set(!showPassword())"
            >
              {{ showPassword() ? 'Hide' : 'Show' }}
            </button>
          </div>
        </app-form-field>

        <div class="form-row">
          <a class="forgot" routerLink="/admin/forgot-password">Forgot password?</a>
        </div>

        <app-captcha (tokenChange)="onCaptchaToken($event)" />

        <app-button type="submit" size="lg" block [loading]="submitting()">Sign in</app-button>
      </form>

      <p class="security-note">
        <app-icon name="lock" [size]="20" />
        This is a restricted system. Sign-in attempts are logged with IP address and device details.
        Unauthorised access is prohibited.
      </p>
    </app-auth-shell>
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }

      .password-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .password-wrap input {
        padding-right: 4rem;
      }
      .password-toggle {
        position: absolute;
        right: 0.4rem;
        border: 0;
        background: transparent;
        font-size: var(--text-xs);
        font-weight: 700;
        color: var(--brand-primary);
        cursor: pointer;
        padding: 0.4rem 0.6rem;
        border-radius: var(--radius-sm);
      }
      .password-toggle:hover {
        background: var(--brand-primary-soft);
      }

      .form-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-2);
        margin-bottom: var(--space-5);
        font-size: var(--text-sm);
      }
      .remember {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        color: var(--text-body);
        cursor: pointer;
      }
      .remember input {
        accent-color: var(--brand-primary);
        width: 1rem;
        height: 1rem;
      }
      .forgot {
        font-weight: 550;
        text-decoration: none;
      }
      .forgot:hover {
        text-decoration: underline;
      }

      .security-note {
        display: flex;
        gap: var(--space-2);
        margin: var(--space-6) 0 0;
        padding-top: var(--space-4);
        border-top: 1px solid var(--border-subtle);
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-faint);
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  protected readonly settingsService = inject(SettingsService);

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  private readonly captcha = viewChild(CaptchaComponent);
  protected readonly captchaToken = signal<string | null>(null);
  protected readonly reason = signal<string>('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(200)]],
  });

  constructor() {
    this.reason.set(this.route.snapshot.queryParamMap.get('reason') ?? '');
  }

  protected reasonMessage(): string | null {
    return REASON_MESSAGES[this.reason()] ?? null;
  }

  protected reasonTone(): 'info' | 'warning' {
    return this.reason() === 'expired' ? 'warning' : 'info';
  }

  protected onCaptchaToken(token: string | null): void {
    this.captchaToken.set(token);
  }

  protected submit(): void {
    if (this.submitting()) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    if (environment.captchaSiteKey && !this.captchaToken()) { this.error.set("Complete the security verification before continuing."); return; }
    const { email, password } = this.form.getRawValue();
    this.submitting.set(true);

    this.auth.login({ email, password, captchaToken: this.captchaToken() ?? undefined }).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.form.controls.password.reset('');
        if (response.status === 'TWO_FACTOR_REQUIRED') {
          void this.router.navigate(['/admin/login/2fa'], {
            queryParams: { returnUrl: this.returnUrl() },
          });
          return;
        }
        this.navigateAfterLogin();
      },
      error: (error: ApiError) => {
        this.submitting.set(false);
        this.captcha()?.reset();
        this.error.set(this.explain(error));
        this.form.controls.password.reset('');
      },
    });
  }

  private navigateAfterLogin(): void {
    const target = this.returnUrl();
    if (this.store.mustChangePassword()) {
      void this.router.navigate(['/admin/profile'], { queryParams: { forceChange: '1' } });
      return;
    }
    void this.router.navigateByUrl(target);
  }

  private returnUrl(): string {
    const value = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/admin';
    // Only allow internal admin paths — prevents an open redirect through the login screen.
    return value.startsWith('/admin') ? value : '/admin';
  }

  /** Maps backend error codes to user-facing copy without leaking account existence. */
  private explain(error: ApiError): string {
    if (error.status === 429) {
      return 'Too many attempts. Please wait a few minutes before trying again.';
    }
    if (error.status === 403) {
      return error.message || 'This account cannot sign in. Contact an administrator.';
    }
    if (error.error === 'CAPTCHA_FAILED') {
      return 'Human verification failed. Please try again.';
    }
    if (error.status === 401) {
      return 'Email or password is incorrect.';
    }
    return error.message || 'Sign-in failed. Please try again.';
  }
}
