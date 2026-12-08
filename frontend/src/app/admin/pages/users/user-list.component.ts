import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Role, UserSummary } from '../../../core/models/admin.models';
import { PageResponse } from '../../../core/models/api.models';
import { RoleAdminService, UserAdminService } from '../../../core/services/admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ApiError } from '../../../core/models/api.models';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/**
 * Staff account list: search, filter by role and status, paginate, and reach the detail screen.
 *
 * <p>Account actions that could lock someone out (suspend, delete, reset password) live on the
 * detail screen behind a confirmation, not in the table, so a mis-click cannot disable a colleague
 * from a list view.
 */
@Component({
  selector: 'app-user-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    PaginationComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ButtonComponent,
    BadgeComponent,
    FormFieldComponent,
    AlertComponent,
    IconComponent,
  ],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss',
})
export class UserListComponent {
  private readonly users = inject(UserAdminService);
  private readonly rolesService = inject(RoleAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<PageResponse<UserSummary> | null>(null);
  protected readonly roles = signal<Role[]>([]);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    role: [''],
    status: [''],
  });

  protected readonly rows = computed(() => this.page()?.content ?? []);
  protected readonly total = computed(() => this.page()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.page()?.page ?? 0);
  protected readonly totalPages = computed(() => this.page()?.totalPages ?? 1);

  private readonly search$ = new Subject<string>();

  constructor() {
    this.search$.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => this.load(0));
    this.rolesService.roles().subscribe({
      next: (roles) => this.roles.set(roles),
      error: () => undefined,
    });
    this.load(0);
  }

  protected onSearch(value: string): void {
    this.search$.next(value);
  }

  protected applyFilters(): void {
    this.load(0);
  }

  protected clearFilters(): void {
    this.filters.reset({ q: '', role: '', status: '' });
    this.load(0);
  }

  protected goToPage(page: number): void {
    this.load(page);
  }

  protected async resendInvite(user: UserSummary): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Resend invitation?',
      message: `A new invitation email will be sent to ${user.email}. The previous link is invalidated.`,
      confirmLabel: 'Send invitation',
    });
    if (!confirmed) {
      return;
    }
    this.users.resendInvitation(user.id).subscribe({
      next: () => this.toast.success('Invitation sent', `An email is on its way to ${user.email}.`),
      error: (error: ApiError) => this.toast.error('Could not send the invitation', error.message),
    });
  }

  protected exportCsv(): void {
    this.exporting.set(true);
    this.users.downloadCsv().subscribe({
      next: (csv) => {
        this.exporting.set(false);
        downloadCsv(csv, `users-${new Date().toISOString().slice(0, 10)}.csv`);
        this.toast.success('Export ready', 'The staff account list has been downloaded.');
      },
      error: (error: ApiError) => {
        this.exporting.set(false);
        this.toast.error(
          'Export failed',
          error.message || 'You may not have permission to export.',
        );
      },
    });
  }

  protected trackUser(_: number, user: UserSummary): number {
    return user.id;
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, role, status } = this.filters.getRawValue();
    this.users
      .list({ q: q || undefined, role: role || undefined, status: status || undefined, page })
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: (error: ApiError) => {
          this.loading.set(false);
          this.error.set(error.message || 'The account list could not be loaded.');
        },
      });
  }
}

/** Triggers a browser download for a CSV payload returned as text. */
export function downloadCsv(csv: string, filename: string): void {
  // Prepend a BOM so spreadsheet software detects UTF-8 (names may contain non-Latin characters).
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
