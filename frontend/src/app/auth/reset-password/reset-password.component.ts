import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SettingsService } from '../../core/services/settings.service';
import { ApiError } from '../../core/models/api.models';
import { AuthShellComponent } from '../shared/auth-shell.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { AlertComponent } from '../../shared/components/alert/alert.component';
import {
  passwordMatchValidator,
  strongPasswordValidator,
} from '../../shared/validators/password.validators';

/**
 * Completes a password reset.
 *
 * <p>The token comes from the email link's query string. It is validated server-side (single use,
 * expiry, hashed at rest). Client validation mirrors the server policy for immediate feedback but
 * the server is authoritative.
 */
@Component({
  selector: 'app-reset-password',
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
      heading="Choose a new password"
      subheading="Pick something long and unique to this account."
      [siteName]="settingsService.siteName()"
    >
      @if (!token()) {
        <app-alert tone="danger" title="This link is incomplete">
          Open the reset link from your email again, or
          <a routerLink="/admin/forgot-password">request a new one</a>.
        </app-alert>
      } @else if (done()) {
        <app-alert tone="success" title="Password updated">
          Your password has been changed and all other sessions were signed out. Sign in with your
          new password.
        </app-alert>
        <app-button link="/admin/login" size="lg" block>Go to sign in</app-button>
      } @else {
        @if (error()) {
          <app-alert tone="danger" title="Could not reset the password">{{ error() }}</app-alert>
        }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <app-form-field
            label="New password"
            inputId="reset-password"
            [required]="true"
            hint="At least 12 characters, including upper and lower case, a number and a symbol."
          >
            <input
              id="reset-password"
              type="password"
              formControlName="password"
              autocomplete="new-password"
              placeholder="New password"
            />
          </app-form-field>

          <app-form-field label="Confirm new password" inputId="reset-confirm" [required]="true">
            <input
              id="reset-confirm"
              type="password"
              formControlName="confirm"
              autocomplete="new-password"
              placeholder="Repeat the password"
            />
          </app-form-field>

          <app-button type="submit" size="lg" block [loading]="submitting()"
            >Set new password</app-button
          >
        </form>
      }
    </app-auth-shell>
  `,
  styles: [
    ':host { display: block; } app-alert { display: block; margin-bottom: var(--space-4); }',
  ],
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  protected readonly settingsService = inject(SettingsService);

  protected readonly token = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  protected readonly submitting = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required, strongPasswordValidator()]],
      confirm: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator('password', 'confirm') },
  );

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    this.submitting.set(true);
    this.auth.resetPassword(this.token(), this.form.getRawValue().password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.done.set(true);
        this.form.reset();
      },
      error: (error: ApiError) => {
        this.submitting.set(false);
        this.error.set(
          error.status === 400 || error.status === 410
            ? 'This reset link has expired or was already used. Request a new one.'
            : error.message || 'The password could not be changed. Please try again.',
        );
      },
    });
  }
}
