import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { Permission, PermissionGroups, Role } from '../../../core/models/admin.models';
import { RoleAdminService } from '../../../core/services/admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ApiError } from '../../../core/models/api.models';

/**
 * Roles & permissions.
 *
 * <p>The permission picker is grouped by module, and the editor refuses to save a permission set the
 * caller does not hold themselves (privilege-escalation prevention). The server enforces the same
 * rule; the UI simply explains it before a failed request.
 */
@Component({
  selector: 'app-role-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    AlertComponent,
    FormFieldComponent,
    ModalComponent,
  ],
  templateUrl: './role-list.component.html',
  styleUrl: './role-list.component.scss',
})
export class RoleListComponent {
  private readonly rolesService = inject(RoleAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly roles = signal<Role[]>([]);
  protected readonly groups = signal<PermissionGroups>({});
  protected readonly error = signal<string | null>(null);

  protected readonly editorOpen = signal(false);
  protected readonly editing = signal<Role | null>(null);
  protected readonly saving = signal(false);
  /**
   * Selections are held as plain strings because they originate from server data (a role's granted
   * codes) rather than from source literals. Narrowing happens at the point of comparison with the
   * signed-in user's own permissions.
   */
  protected readonly selectedPermissions = signal<string[]>([]);
  protected readonly escalationError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Z][A-Z0-9_]{2,39}$/)]],
    name: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', [Validators.maxLength(300)]],
  });

  protected readonly moduleKeys = computed(() => Object.keys(this.groups()).sort());

  constructor() {
    this.load();
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset({ code: '', name: '', description: '' });
    this.form.controls.code.enable();
    this.selectedPermissions.set([]);
    this.escalationError.set(null);
    this.editorOpen.set(true);
  }

  protected openEdit(role: Role): void {
    this.editing.set(role);
    this.form.reset({
      code: role.code,
      name: role.name,
      description: role.description ?? '',
    });
    // System role codes are immutable: they are referenced by the security configuration.
    this.form.controls.code.disable();
    this.selectedPermissions.set([...role.permissions]);
    this.escalationError.set(null);
    this.editorOpen.set(true);
  }

  protected togglePermission(code: string): void {
    this.selectedPermissions.update((current) =>
      current.includes(code) ? current.filter((value) => value !== code) : [...current, code],
    );
    this.escalationError.set(null);
  }

  protected hasPermission(code: string): boolean {
    return this.selectedPermissions().includes(code);
  }

  protected permissionsForModule(moduleKey: string): Permission[] {
    return this.groups()[moduleKey] ?? [];
  }

  protected selectAllInModule(moduleKey: string): void {
    const codes = this.permissionsForModule(moduleKey).map((permission) => permission.code);
    const allSelected = codes.every((code) => this.hasPermission(code));
    this.selectedPermissions.update((current) =>
      allSelected
        ? current.filter((code) => !codes.includes(code))
        : [...new Set([...current, ...codes])],
    );
  }

  protected moduleAllSelected(moduleKey: string): boolean {
    const codes = this.permissionsForModule(moduleKey).map((permission) => permission.code);
    return codes.length > 0 && codes.every((code) => this.hasPermission(code));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    // Privilege escalation check, mirroring the server rule.
    const held = new Set(this.store.permissionCodes());
    const missing = this.selectedPermissions().filter((permission) => !held.has(permission));
    if (missing.length > 0 && !this.store.hasRole('SUPER_ADMIN')) {
      this.escalationError.set(
        `You cannot grant permissions you do not hold: ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}.`,
      );
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      code: value.code,
      name: value.name,
      description: value.description || undefined,
      permissionCodes: this.selectedPermissions(),
    };

    this.saving.set(true);
    const editing = this.editing();
    const request = editing
      ? this.rolesService.update(editing.id, payload)
      : this.rolesService.create(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editorOpen.set(false);
        this.toast.success(editing ? 'Role updated' : 'Role created');
        this.load();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.escalationError.set(error.message || 'The role could not be saved.');
      },
    });
  }

  protected async deleteRole(role: Role): Promise<void> {
    if (role.systemRole) {
      this.toast.warning(
        'System roles cannot be deleted',
        'You can edit their permissions instead.',
      );
      return;
    }
    const confirmed = await this.confirm.ask({
      title: `Delete the ${role.name} role?`,
      message:
        role.userCount > 0
          ? `${role.userCount} account(s) currently hold this role. The server will refuse the deletion until they are reassigned.`
          : 'This cannot be undone. The role will no longer be assignable.',
      confirmLabel: 'Delete role',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.rolesService.delete(role.id).subscribe({
      next: () => {
        this.toast.success('Role deleted');
        this.load();
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.rolesService
      .roles()
      .pipe(catchError(() => of([] as Role[])))
      .subscribe((roles) => {
        this.roles.set(roles);
        this.loading.set(false);
        if (roles.length === 0) {
          this.error.set('Roles could not be loaded.');
        }
      });
    this.rolesService
      .grouped()
      .pipe(catchError(() => of({} as PermissionGroups)))
      .subscribe((groups) => this.groups.set(groups));
  }
}
