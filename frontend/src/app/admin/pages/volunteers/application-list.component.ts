import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { VolunteerApplication } from '../../../core/models/content.models';
import { ApiError, PageResponse } from '../../../core/models/api.models';
import { OperationsAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { downloadCsv } from '../users/user-list.component';

/**
 * Volunteer applications.
 *
 * Reviewing an application is a two-step flow: open the full application (which contains personal
 * data the list view deliberately omits), then approve or decline with a note. Approving creates a
 * volunteer record, so the decision is confirmed before it is taken.
 */
@Component({
  selector: 'app-application-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    DatePipe,
    ReactiveFormsModule,
    ContentListShellComponent,
    ButtonComponent,
    BadgeComponent,
    ModalComponent,
    FormFieldComponent,
    AlertComponent,
  ],
  templateUrl: './application-list.component.html',
  styleUrl: './application-list.component.scss',
})
export class ApplicationListComponent {
  private readonly operations = inject(OperationsAdminService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<VolunteerApplication> | null>(null);

  protected readonly detailOpen = signal(false);
  protected readonly selected = signal<VolunteerApplication | null>(null);
  protected readonly reviewing = signal(false);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    status: [''],
  });

  protected readonly reviewForm = this.fb.nonNullable.group({
    decision: ['APPROVED'],
    notes: [''],
  });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'PENDING', label: 'Pending' },
        { value: 'UNDER_REVIEW', label: 'Under review' },
        { value: 'APPROVED', label: 'Approved' },
        { value: 'REJECTED', label: 'Declined' },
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

  protected openApplication(application: VolunteerApplication): void {
    this.selected.set(application);
    this.reviewForm.reset({ decision: 'APPROVED', notes: application.reviewNotes ?? '' });
    this.detailOpen.set(true);
  }

  protected submitReview(): void {
    const application = this.selected();
    if (!application) {
      return;
    }
    const { decision, notes } = this.reviewForm.getRawValue();
    this.reviewing.set(true);
    this.operations.reviewApplication(application.id, decision, notes || undefined).subscribe({
      next: (updated) => {
        this.reviewing.set(false);
        this.detailOpen.set(false);
        this.toast.success(
          decision === 'APPROVED' ? 'Application approved' : 'Application declined',
          decision === 'APPROVED'
            ? 'A volunteer record was created and the applicant can now be scheduled.'
            : 'The applicant will not be added to the volunteer register.',
        );
        void updated;
        this.load(this.currentPage());
      },
      error: (error: ApiError) => {
        this.reviewing.set(false);
        this.toast.error('Could not record the decision', error.message);
      },
    });
  }

  protected exportCsv(): void {
    this.exporting.set(true);
    this.operations.exportVolunteers().subscribe({
      next: (csv) => {
        this.exporting.set(false);
        downloadCsv(csv, `volunteers-${new Date().toISOString().slice(0, 10)}.csv`);
        this.toast.success('Export ready');
      },
      error: (error: ApiError) => {
        this.exporting.set(false);
        this.toast.error('Export failed', error.message);
      },
    });
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.operations
      .applications({ q: q || undefined, status: status || undefined, page })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('Applications could not be loaded.');
          return;
        }
        this.result.set(response);
      });
  }
}
