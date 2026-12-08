import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SettingsService } from '../../core/services/settings.service';
import { ApiError } from '../../core/models/api.models';
import { AuthShellComponent } from '../shared/auth-shell.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { AlertComponent } from '../../shared/components/alert/alert.component';
import { CaptchaComponent } from '../../shared/components/captcha/captcha.component';

/**
 * Forgot-password request.
 *
 * <p>The success state is intentionally identical whether or not the email exists — the backend
 * always returns the same response for the same reason, so this page cannot be used to discover
 * which addresses have staff accounts.
 */
@Component({
  selector: 'app-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShellComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    CaptchaComponent,
  ],
  template: `
    <app-auth-shell
      heading="Reset your password"
      subheading="Enter the email address on your staff account and we will send a reset link."
      [siteName]="settingsService.siteName()"
    >
      @if (sent()) {
        <app-alert tone="success" title="Check your inbox">
          If an account exists for that address, a reset link is on its way. The link expires in 60
          minutes and can be used once.
        </app-alert>
        <p class="hint">
          Nothing arrived? Check your spam folder, or ask an administrator to send a new invitation.
        </p>
        <app-button link="/admin/login" variant="ghost" block>Back to sign in</app-button>
      } @else {
        @if (error()) {
          <app-alert tone="danger">{{ error() }}</app-alert>
        }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <app-form-field label="Email address" inputId="forgot-email" [required]="true">
            <input
              id="forgot-email"
              type="email"
              formControlName="email"
              autocomplete="username"
              inputmode="email"
              placeholder="you@organisation.org"
            />
          </app-form-field>
          <app-captcha (tokenChange)="onCaptchaToken($event)" />
          <app-button type="submit" size="lg" block [loading]="submitting()"
            >Send reset link</app-button
          >
        </form>
        <p class="hint">
          <a routerLink="/admin/login">← Back to sign in</a>
        </p>
      }
    </app-auth-shell>
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .hint {
        margin: var(--space-4) 0 0;
        font-size: var(--text-xs);
        color: var(--text-muted);
        line-height: 1.6;
      }
      .hint a {
        font-weight: 550;
        text-decoration: none;
      }
    `,
  ],
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  protected readonly settingsService = inject(SettingsService);

  protected readonly submitting = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly captchaToken = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
  });

  protected onCaptchaToken(token: string | null): void {
    this.captchaToken.set(token);
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    this.submitting.set(true);
    this.auth
      .requestPasswordReset(this.form.getRawValue().email, this.captchaToken() ?? undefined)
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.sent.set(true);
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          // Only surface throttling/transport problems; never reveal whether the address exists.
          this.error.set(
            error.status === 429
              ? 'Too many requests. Please wait a few minutes.'
              : error.status === 0
                ? 'The server could not be reached. Please try again.'
                : null,
          );
          if (error.status === 0 || error.status === 429) {
            return;
          }
          this.sent.set(true);
        },
      });
  }
}
