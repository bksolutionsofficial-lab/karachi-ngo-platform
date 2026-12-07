import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AuditEntry, LoginHistoryEntry, Role, UserDetail } from '../../../core/models/admin.models';
import { PageResponse } from '../../../core/models/api.models';
import { RoleAdminService, UserAdminService } from '../../../core/services/admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ApiError } from '../../../core/models/api.models';

type Tab = 'details' | 'roles' | 'security' | 'sessions' | 'history';

/**
 * User detail — the single place where a life-cycle action can be taken.
 *
 * <p>Guarded actions:
 *  - Status changes (activate / deactivate / suspend) require a reason and a confirmation.
 *  - Unlock clears a lockout without changing the password.
 *  - Password reset either emails a link or sets a temporary password that forces a change.
 *  - 2FA reset removes the user's second factor — destructive, so it is confirmed explicitly.
 *  - Session revocation ends every active session for that user immediately.
 *  - Delete is only offered for accounts that are not the last Super Admin (the server enforces
 *    this too; the UI simply avoids presenting an action that will fail).
 */
@Component({
  selector: 'app-user-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    PageHeaderComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ModalComponent,
  ],
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.scss',
})
export class UserDetailComponent {
  private readonly users = inject(UserAdminService);
  private readonly rolesService = inject(RoleAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly busy = signal<string | null>(null);
  protected readonly user = signal<UserDetail | null>(null);
  protected readonly allRoles = signal<Role[]>([]);
  protected readonly tab = signal<Tab>('details');

  protected readonly history = signal<PageResponse<LoginHistoryEntry> | null>(null);
  protected readonly auditTrail = signal<PageResponse<AuditEntry> | null>(null);
  protected readonly historyLoading = signal(false);

  protected readonly passwordModalOpen = signal(false);
  protected readonly roleModalOpen = signal(false);

  protected readonly isSelf = computed(() => this.user()?.id === this.store.user()?.id);
  /** Shown in the summary; deleting/editing the last Super Admin is blocked by the API. */
  protected readonly isSuperAdmin = computed(
    () => this.user()?.roles.some((role) => role.code === 'SUPER_ADMIN') ?? false,
  );

  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'details', label: 'Details' },
    { id: 'roles', label: 'Roles & permissions' },
    { id: 'security', label: 'Security' },
    { id: 'sessions', label: 'Sessions' },
    { id: 'history', label: 'Audit trail' },
  ];

  protected readonly statusForm = this.fb.nonNullable.group({
    status: ['ACTIVE', Validators.required],
    reason: [''],
  });

  protected readonly detailsForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', [Validators.maxLength(30)]],
    designation: ['', [Validators.maxLength(120)]],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    mode: ['email'],
    temporaryPassword: [''],
    forceChange: [true],
  });

  protected readonly roleControl = this.fb.nonNullable.control<string[]>([]);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = Number(params.get('id'));
      if (Number.isFinite(id) && id > 0) {
        this.load(id);
      }
    });

    this.rolesService.roles().subscribe({
      next: (roles) => this.allRoles.set(roles),
      error: () => undefined,
    });
  }

  protected switchTab(tab: Tab): void {
    this.tab.set(tab);
    if (tab === 'history') {
      this.loadHistory();
    }
  }

  protected saveDetails(): void {
    const user = this.user();
    if (!user || this.detailsForm.invalid) {
      this.detailsForm.markAllAsTouched();
      return;
    }
    this.busy.set('details');
    const value = this.detailsForm.getRawValue();
    this.users
      .update(user.id, {
        firstName: value.firstName,
        lastName: value.lastName,
        phone: value.phone || undefined,
        designation: value.designation || undefined,
      })
      .subscribe({
        next: (updated) => {
          this.busy.set(null);
          this.user.set(updated);
          this.toast.success('Profile updated');
        },
        error: (error: ApiError) => {
          this.busy.set(null);
          this.toast.error('Update failed', error.message);
        },
      });
  }

  protected async changeStatus(status: string): Promise<void> {
    const user = this.user();
    if (!user) {
      return;
    }
    const verb = STATUS_VERBS[status] ?? 'change the status of';
    const confirmed = await this.confirm.ask({
      title: `${verb}?`,
      message:
        status === 'SUSPENDED'
          ? `${user.fullName} will be signed out immediately and cannot sign in until reactivated.`
          : `${user.fullName}'s account status will change to ${humanise(status)}.`,
      confirmLabel: 'Confirm',
      tone: status === 'SUSPENDED' ? 'danger' : 'default',
    });
    if (!confirmed) {
      return;
    }

    this.busy.set(`status-${status}`);
    this.users
      .updateStatus(user.id, status, this.statusForm.getRawValue().reason || undefined)
      .subscribe({
        next: (updated) => {
          this.busy.set(null);
          this.user.set(updated);
          this.toast.success(
            'Status updated',
            `The account is now ${humanise(status).toLowerCase()}.`,
          );
        },
        error: (error: ApiError) => {
          this.busy.set(null);
          this.toast.error('Status change failed', this.explain(error));
        },
      });
  }

  protected unlock(): void {
    const user = this.user();
    if (!user) {
      return;
    }
    this.busy.set('unlock');
    this.users.unlock(user.id).subscribe({
      next: () => {
        this.busy.set(null);
        void this.reload();
        this.toast.success('Account unlocked', 'Failed sign-in attempts have been cleared.');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Unlock failed', error.message);
      },
    });
  }

  protected openPasswordModal(): void {
    this.passwordForm.reset({ mode: 'email', temporaryPassword: '', forceChange: true });
    this.passwordModalOpen.set(true);
  }

  protected submitPasswordReset(): void {
    const user = this.user();
    if (!user) {
      return;
    }
    const { mode, temporaryPassword, forceChange } = this.passwordForm.getRawValue();
    const sendEmail = mode === 'email';
    if (!sendEmail && temporaryPassword.length < 12) {
      this.passwordForm.controls.temporaryPassword.setErrors({
        minlength: { requiredLength: 12 },
      });
      return;
    }
    this.busy.set('password');
    this.users
      .resetPassword(user.id, {
        sendEmail,
        temporaryPassword: sendEmail ? undefined : temporaryPassword,
        forceChange,
      })
      .subscribe({
        next: () => {
          this.busy.set(null);
          this.passwordModalOpen.set(false);
          this.toast.success(
            sendEmail ? 'Reset email sent' : 'Temporary password set',
            sendEmail
              ? `${user.email} will receive a single-use reset link.`
              : 'Share the temporary password through a secure channel. It is not visible again.',
          );
        },
        error: (error: ApiError) => {
          this.busy.set(null);
          this.toast.error('Password reset failed', error.message);
        },
      });
  }

  protected async resetTwoFactor(): Promise<void> {
    const user = this.user();
    if (!user) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: 'Reset two-factor authentication?',
      message: `${user.fullName} will be able to sign in with a password alone until they enrol again. Only do this after verifying their identity.`,
      confirmLabel: 'Reset 2FA',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.busy.set('2fa');
    this.users.resetTwoFactor(user.id).subscribe({
      next: () => {
        this.busy.set(null);
        void this.reload();
        this.toast.success('Two-factor reset', 'The user must enrol a new device at next sign-in.');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Reset failed', error.message);
      },
    });
  }

  protected async revokeSessions(): Promise<void> {
    const user = this.user();
    if (!user) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: 'Sign out everywhere?',
      message: `Every active session for ${user.fullName} will end immediately, on all devices.`,
      confirmLabel: 'Revoke sessions',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.busy.set('sessions');
    this.users.revokeSessions(user.id).subscribe({
      next: () => {
        this.busy.set(null);
        void this.reload();
        this.toast.success('Sessions revoked');
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Revoke failed', error.message);
      },
    });
  }

  protected openRoleModal(): void {
    const current = this.user()?.roles.map((role) => role.code) ?? [];
    this.roleControl.setValue(current);
    this.roleModalOpen.set(true);
  }

  protected toggleRole(code: string): void {
    const current = this.roleControl.value;
    this.roleControl.setValue(
      current.includes(code) ? current.filter((value) => value !== code) : [...current, code],
    );
  }

  protected hasRole(code: string): boolean {
    return this.roleControl.value.includes(code);
  }

  protected saveRoles(): void {
    const user = this.user();
    if (!user) {
      return;
    }
    this.busy.set('roles');
    this.users.assignRoles(user.id, this.roleControl.value).subscribe({
      next: (updated) => {
        this.busy.set(null);
        this.roleModalOpen.set(false);
        this.user.set(updated);
        this.toast.success('Roles updated');
        if (this.isSelf()) {
          // The caller's own permissions may have changed — refresh the store from the API.
          this.toast.info('Your own roles changed', 'Reload the page if menus look out of date.');
        }
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Could not update roles', this.explain(error));
      },
    });
  }

  protected async deleteUser(): Promise<void> {
    const user = this.user();
    if (!user) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: `Delete ${user.fullName}?`,
      message:
        'The account is soft-deleted: it disappears from this list and the user can no longer sign in. Audit records are retained.',
      confirmLabel: 'Delete account',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.busy.set('delete');
    this.users.delete(user.id).subscribe({
      next: () => {
        this.busy.set(null);
        this.toast.success('Account deleted');
        void this.router.navigate(['/admin/users']);
      },
      error: (error: ApiError) => {
        this.busy.set(null);
        this.toast.error('Delete failed', this.explain(error));
      },
    });
  }

  protected initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  protected humanise = humanise;

  private reload(): void {
    const user = this.user();
    if (user) {
      this.load(user.id);
    }
  }

  private load(id: number): void {
    this.loading.set(true);
    this.users
      .get(id)
      .pipe(catchError(() => of(null)))
      .subscribe((user) => {
        this.loading.set(false);
        if (!user) {
          this.toast.error('Account not found', 'It may have been deleted.');
          void this.router.navigate(['/admin/users']);
          return;
        }
        this.user.set(user);
        this.detailsForm.setValue({
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone ?? '',
          designation: user.designation ?? '',
        });
        this.statusForm.controls.status.setValue(user.status);
      });
  }

  private loadHistory(): void {
    const user = this.user();
    if (!user) {
      return;
    }
    this.historyLoading.set(true);
    this.users.loginHistory(user.id, 0, 25).subscribe({
      next: (response) => {
        this.history.set(response);
        this.historyLoading.set(false);
      },
      error: () => this.historyLoading.set(false),
    });
    this.users.auditHistory(user.id, 0, 25).subscribe({
      next: (response) => this.auditTrail.set(response),
      error: () => undefined,
    });
  }

  private explain(error: ApiError): string {
    if (error.status === 409) {
      return error.message || 'That change conflicts with the current state of the system.';
    }
    if (error.status === 403) {
      return (
        error.message || 'You do not have permission, or this would remove the last Super Admin.'
      );
    }
    return error.message || 'The operation failed.';
  }
}

const STATUS_VERBS: Record<string, string> = {
  ACTIVE: 'Reactivate this account',
  INACTIVE: 'Deactivate this account',
  SUSPENDED: 'Suspend this account',
};

export function humanise(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
