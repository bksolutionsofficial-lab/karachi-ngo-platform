import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { RoleAdminService, UserAdminService } from '../../../core/services/admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { Role } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';

/**
 * Invite a staff member.
 *
 * <p>No password is chosen here. The server creates the account in PENDING state, generates a
 * single-use invitation token (hashed at rest, 72-hour expiry) and emails the link. This is
 * safer than an administrator inventing and transmitting a password.
 */
@Component({
  selector: 'app-user-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-page-header
      title="Invite a staff member"
      subtitle="They receive an email invitation and set their own password. No password is created here."
      eyebrow="Users"
    >
      <app-button variant="ghost" size="sm" link="/admin/users">← Cancel</app-button>
    </app-page-header>

    @if (error()) {
      <app-alert tone="danger" title="The invitation could not be created">{{ error() }}</app-alert>
    }

    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="form-card">
      <fieldset class="section">
        <legend class="section__legend">Person</legend>
        <div class="row">
          <app-form-field label="First name" inputId="nu-first" [required]="true">
            <input
              id="nu-first"
              type="text"
              formControlName="firstName"
              autocomplete="given-name"
            />
          </app-form-field>
          <app-form-field label="Last name" inputId="nu-last" [required]="true">
            <input id="nu-last" type="text" formControlName="lastName" autocomplete="family-name" />
          </app-form-field>
        </div>
        <app-form-field
          label="Work email address"
          inputId="nu-email"
          [required]="true"
          hint="The invitation is sent here. Check the domain before inviting."
        >
          <input
            id="nu-email"
            type="email"
            formControlName="email"
            autocomplete="email"
            inputmode="email"
          />
        </app-form-field>
        <div class="row">
          <app-form-field label="Phone (optional)" inputId="nu-phone">
            <input id="nu-phone" type="tel" formControlName="phone" autocomplete="tel" />
          </app-form-field>
          <app-form-field label="Designation (optional)" inputId="nu-designation">
            <input
              id="nu-designation"
              type="text"
              formControlName="designation"
              placeholder="e.g. Finance Officer"
            />
          </app-form-field>
        </div>
      </fieldset>

      <fieldset class="section">
        <legend class="section__legend">Access</legend>
        <p class="section__note">
          You can only grant a role whose permissions you already hold. Roles are additive.
        </p>

        <div class="role-grid" role="group" aria-label="Roles">
          @for (role of roles(); track role.id) {
            <label class="role-card" [class.role-card--selected]="selected().includes(role.code)">
              <input
                type="checkbox"
                [checked]="selected().includes(role.code)"
                (change)="toggleRole(role.code)"
              />
              <span class="role-card__body">
                <span class="role-card__name">{{ role.name }}</span>
                <span class="role-card__code">{{ role.code }}</span>
                @if (role.description) {
                  <span class="role-card__description">{{ role.description }}</span>
                }
              </span>
            </label>
          }
        </div>

        <label class="checkbox">
          <input type="checkbox" formControlName="sendInvitation" />
          <span>Send the invitation email now</span>
        </label>
        <p class="section__hint">
          If you uncheck this, the account is created in PENDING state and you can resend the
          invitation from the account list.
        </p>
      </fieldset>

      <div class="actions">
        <app-button type="submit" size="lg" [loading]="submitting()">Create invitation</app-button>
        <app-button variant="ghost" link="/admin/users">Cancel</app-button>
      </div>
    </form>
  `,
  styles: [
    `
      .form-card {
        max-width: 52rem;
      }
      .section {
        margin: 0 0 var(--space-5);
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .section__legend {
        padding: 0 var(--space-2);
        font-family: var(--font-display);
        font-size: 1.05rem;
        font-weight: 600;
      }
      .section__note,
      .section__hint {
        margin: 0 0 var(--space-4);
        font-size: var(--text-xs);
        color: var(--text-muted);
        line-height: 1.6;
      }
      .section__hint {
        margin: var(--space-2) 0 0;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-4);
      }
      .role-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
        gap: var(--space-2);
        margin-bottom: var(--space-4);
      }
      .role-card {
        display: flex;
        gap: var(--space-2);
        padding: var(--space-3);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-control);
        cursor: pointer;
      }
      .role-card:hover {
        border-color: var(--brand-primary);
      }
      .role-card--selected {
        border-color: var(--brand-primary);
        background: var(--brand-primary-soft);
      }
      .role-card input {
        margin-top: 0.2rem;
        accent-color: var(--brand-primary);
        flex: none;
      }
      .role-card__body {
        display: grid;
        gap: 0.1rem;
      }
      .role-card__name {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-strong);
      }
      .role-card__code {
        font-family: var(--font-mono);
        font-size: 0.62rem;
        color: var(--text-faint);
      }
      .role-card__description {
        font-size: var(--text-xs);
        color: var(--text-muted);
        line-height: 1.5;
      }
      .checkbox {
        display: flex;
        align-items: flex-start;
        gap: var(--space-2);
        font-size: var(--text-sm);
        color: var(--text-body);
        cursor: pointer;
      }
      .checkbox input {
        margin-top: 0.15rem;
        accent-color: var(--brand-primary);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-3);
      }
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      @media (max-width: 620px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class UserFormComponent {
  private readonly users = inject(UserAdminService);
  private readonly rolesService = inject(RoleAdminService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly roles = signal<Role[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    phone: ['', [Validators.maxLength(30)]],
    designation: ['', [Validators.maxLength(120)]],
    sendInvitation: [true],
  });

  constructor() {
    this.rolesService.roles().subscribe({
      next: (roles) =>
        this.roles.set(
          roles.filter((role) => role.code !== 'SUPER_ADMIN' || this.store.hasRole('SUPER_ADMIN')),
        ),
      error: () => this.error.set('Roles could not be loaded. Reload the page and try again.'),
    });
  }

  protected toggleRole(code: string): void {
    this.selected.update((current) =>
      current.includes(code) ? current.filter((value) => value !== code) : [...current, code],
    );
  }

  protected submit(): void {
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    if (this.selected().length === 0) {
      this.error.set('Choose at least one role. An account with no role cannot access the panel.');
      return;
    }

    this.submitting.set(true);
    const value = this.form.getRawValue();
    this.users
      .create({
        email: value.email,
        firstName: value.firstName,
        lastName: value.lastName,
        phone: value.phone || undefined,
        designation: value.designation || undefined,
        roleCodes: this.selected(),
        sendInvitation: value.sendInvitation,
      })
      .subscribe({
        next: (user) => {
          this.submitting.set(false);
          this.toast.success(
            'Invitation created',
            value.sendInvitation
              ? `An invitation email was sent to ${value.email}.`
              : 'The account is pending. Resend the invitation from the account list.',
          );
          void this.router.navigate(['/admin/users', user.id]);
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          if (error.fieldErrors?.length) {
            for (const detail of error.fieldErrors) {
              this.form.get(detail.field)?.setErrors({ server: detail.message });
            }
            this.error.set('Please correct the highlighted fields.');
            return;
          }
          this.error.set(error.message || 'The invitation could not be created.');
        },
      });
  }
}
