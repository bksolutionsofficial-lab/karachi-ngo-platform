import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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
 * Invitation acceptance: the invitee sets their name and password, activating the account created
 * by an administrator. The invitation token is single use and expires.
 */
@Component({
  selector: 'app-accept-invitation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    AuthShellComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-auth-shell
      heading="Accept your invitation"
      subheading="Confirm your name and choose a password to activate your account."
      [siteName]="settingsService.siteName()"
    >
      @if (!token()) {
        <app-alert tone="danger" title="This link is incomplete">
          Please use the invitation link from your email, or ask an administrator to resend it.
        </app-alert>
      } @else if (error()) {
        <app-alert tone="danger" title="Could not activate your account">{{ error() }}</app-alert>
        <p class="hint">
          Invitations expire after 72 hours. Ask your administrator to resend one if this link is no
          longer valid.
        </p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <app-form-field label="First name" inputId="invite-first" [required]="true">
              <input
                id="invite-first"
                type="text"
                formControlName="firstName"
                autocomplete="given-name"
              />
            </app-form-field>
            <app-form-field label="Last name" inputId="invite-last" [required]="true">
              <input
                id="invite-last"
                type="text"
                formControlName="lastName"
                autocomplete="family-name"
              />
            </app-form-field>
          </div>

          <app-form-field
            label="Password"
            inputId="invite-password"
            [required]="true"
            hint="At least 12 characters, including upper and lower case, a number and a symbol."
          >
            <input
              id="invite-password"
              type="password"
              formControlName="password"
              autocomplete="new-password"
            />
          </app-form-field>

          <app-form-field label="Confirm password" inputId="invite-confirm" [required]="true">
            <input
              id="invite-confirm"
              type="password"
              formControlName="confirm"
              autocomplete="new-password"
            />
          </app-form-field>

          <app-button type="submit" size="lg" block [loading]="submitting()"
            >Activate account</app-button
          >
        </form>
      }
    </app-auth-shell>
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-3);
      }
      .hint {
        font-size: var(--text-xs);
        color: var(--text-muted);
        line-height: 1.6;
      }
      @media (max-width: 480px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AcceptInvitationComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  protected readonly settingsService = inject(SettingsService);

  protected readonly token = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(80)]],
      lastName: ['', [Validators.required, Validators.maxLength(80)]],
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
    const { firstName, lastName, password } = this.form.getRawValue();
    this.submitting.set(true);
    this.auth
      .acceptInvitation({ token: this.token(), newPassword: password, firstName, lastName })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          void this.router.navigate(['/admin/login'], {
            queryParams: { reason: 'password-reset' },
          });
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.error.set(
            error.status === 400 || error.status === 410
              ? 'This invitation has expired or was already accepted.'
              : error.message || 'Activation failed. Please try again.',
          );
        },
      });
  }
}
