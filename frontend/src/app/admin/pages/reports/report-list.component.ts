import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ReportDocument } from '../../../core/models/content.models';
import { PageResponse, ApiError } from '../../../core/models/api.models';
import { OperationsAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import {} from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

/**
 * Reports & publications list.
 *
 * Publishing and deleting are separate actions with separate permissions; deleting is confirmed
 * because it removes content from the public site.
 */
@Component({
  selector: 'app-report-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ReactiveFormsModule, RouterLink, ContentListShellComponent, BadgeComponent],
  templateUrl: './report-list.html',
  styleUrl: '../../components/content-list-shell.component.scss',
})
export class ReportListComponent {
  private readonly service = inject(OperationsAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<ReportDocument> | null>(null);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    status: [''],
  });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'PUBLISHED', label: 'Published' },
        { value: 'DRAFT', label: 'Draft' },
        { value: 'ARCHIVED', label: 'Archived' },
      ],
    },
  ];

  protected readonly rows = computed(() => this.result()?.content ?? []);
  protected readonly total = computed(() => this.result()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.result()?.page ?? 0);
  protected readonly totalPages = computed(() => this.result()?.totalPages ?? 1);

  constructor() {
    this.load(0);
  }

  protected reload(page: number): void {
    this.load(page);
  }

  protected reset(): void {
    this.filters.reset({ q: '', status: '' });
    this.load(0);
  }

  /**
   * Public download link for a published report.
   *
   * Reports key their public URL by id, not slug — the backend exposes
   * GET /api/v1/public/reports/{id}/download, so this mirrors that contract instead of inventing a
   * slug route that would 404.
   */
  protected publicUrl(id: number): string {
    return `${environment.apiBaseUrl}/public/reports/${id}/download`;
  }

  protected togglePublish(item: ReportDocument): void {
    const publishing = item.status !== 'PUBLISHED';
    this.service.publishReport(item.id, publishing).subscribe({
      next: () => {
        this.toast.success(publishing ? 'Published' : 'Unpublished');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Action failed', error.message),
    });
  }

  protected async remove(item: ReportDocument): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this item?',
      message:
        'It will disappear from the public site. The audit trail and revision history are retained.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.service.deleteReport(item.id).subscribe({
      next: () => {
        this.toast.success('Deleted');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    // The reports endpoint returns the full published set (it is small and unpaginated).
    this.service
      .reports()
      .pipe(catchError(() => of(null)))
      .subscribe((reports) => {
        this.loading.set(false);
        if (!reports) {
          this.error.set('The list could not be loaded. Check your connection and try again.');
          return;
        }
        const filtered = reports.filter((report) => {
          const matchesQuery = !q || report.title.toLowerCase().includes(q.toLowerCase());
          const matchesStatus = !status || report.status === status;
          return matchesQuery && matchesStatus;
        });
        this.result.set({
          content: filtered,
          page: 0,
          size: filtered.length || 20,
          totalElements: filtered.length,
          totalPages: 1,
          first: true,
          last: true,
        });
      });
  }
}
