import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';
import { SettingsService } from '../../core/services/settings.service';
import { ApiError } from '../../core/models/api.models';
import { AuthShellComponent } from '../shared/auth-shell.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { AlertComponent } from '../../shared/components/alert/alert.component';

/**
 * TOTP challenge step.
 *
 * <p>The challenge token is short-lived and single-use; it is held in the AuthStore (memory only)
 * and cleared by setSession on success. The code input uses `one-time-code` autocomplete so mobile
 * authenticators can autofill it, and accepts a recovery code in the same field because users who
 * have lost their device should not be stuck behind a toggle.
 */
@Component({
  selector: 'app-two-factor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShellComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-auth-shell
      heading="Two-factor verification"
      subheading="Enter the six-digit code from your authenticator app, or one of your recovery codes."
      [siteName]="settingsService.siteName()"
    >
      @if (!challenge()) {
        <app-alert tone="warning" title="No pending challenge">
          This page is only reachable immediately after signing in. Please
          <a routerLink="/admin/login">sign in again</a>.
        </app-alert>
      } @else {
        @if (error()) {
          <app-alert tone="danger" title="Verification failed">{{ error() }}</app-alert>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <app-form-field
            label="Authentication code"
            inputId="otp-code"
            [required]="true"
            hint="You can enter a recovery code here if you no longer have your device."
          >
            <input
              id="otp-code"
              type="text"
              formControlName="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              autocapitalize="characters"
              spellcheck="false"
              maxlength="11"
              placeholder="123 456"
              class="otp-input"
              [attr.aria-invalid]="form.controls.code.invalid && form.controls.code.touched"
            />
          </app-form-field>

          <app-button type="submit" size="lg" block [loading]="submitting()"
            >Verify and continue</app-button
          >
        </form>

        <div class="recovery-help">
          <h2 class="recovery-help__title">Lost your device?</h2>
          <p>
            Enter one of the recovery codes you saved when you set up two-factor authentication.
            Each code works once. If you have none left, ask an administrator to reset your 2FA —
            you will need to prove your identity in person or by a verified channel.
          </p>
          <a class="back" routerLink="/admin/login">← Use a different account</a>
        </div>
      }
    </app-auth-shell>
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .otp-input {
        font-family: var(--font-mono);
        font-size: 1.3rem;
        letter-spacing: 0.35em;
        text-align: center;
      }
      .recovery-help {
        margin-top: var(--space-6);
        padding-top: var(--space-5);
        border-top: 1px solid var(--border-subtle);
        font-size: var(--text-xs);
        line-height: 1.7;
        color: var(--text-muted);
      }
      .recovery-help__title {
        margin: 0 0 var(--space-2);
        font-family: var(--font-body);
        font-size: var(--text-sm);
      }
      .recovery-help p {
        margin: 0 0 var(--space-3);
      }
      .back {
        font-weight: 550;
        text-decoration: none;
      }
    `,
  ],
})
export class TwoFactorComponent {
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  protected readonly settingsService = inject(SettingsService);

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly challenge = this.store.twoFactorChallenge;

  protected readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(11)]],
  });

  protected submit(): void {
    const challengeToken = this.store.twoFactorChallenge();
    if (!challengeToken) {
      return;
    }
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    this.submitting.set(true);

    this.auth
      .verifyTwoFactor({ challengeToken, code: this.form.getRawValue().code.replace(/\s/g, '') })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.form.reset();
          if (this.store.mustChangePassword()) {
            void this.router.navigate(['/admin/profile'], { queryParams: { forceChange: '1' } });
            return;
          }
          const returnTarget = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/admin';
          void this.router.navigateByUrl(
            returnTarget.startsWith('/admin') ? returnTarget : '/admin',
          );
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.form.controls.code.reset('');
          this.error.set(
            error.status === 429
              ? 'Too many attempts. Please wait before trying again.'
              : 'That code is not valid or has expired. Try again, or use a recovery code.',
          );
        },
      });
  }
}
