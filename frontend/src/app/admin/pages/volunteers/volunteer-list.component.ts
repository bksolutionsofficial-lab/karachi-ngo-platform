import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { Volunteer } from '../../../core/models/content.models';
import { ApiError, PageResponse } from '../../../core/models/api.models';
import { OperationsAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';

/** Volunteer register — active and former volunteers, with hours and placement notes. */
@Component({
  selector: 'app-volunteer-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    ReactiveFormsModule,
    ContentListShellComponent,
    BadgeComponent,
    ButtonComponent,
    ModalComponent,
    FormFieldComponent,
  ],
  template: `
    <app-page-header
      title="Volunteer register"
      subtitle="Approved volunteers, their placements and logged hours."
      eyebrow="Volunteers"
    >
      <app-button variant="ghost" size="sm" link="/admin/volunteers/applications">
        Applications queue →
      </app-button>
    </app-page-header>

    <app-content-list-shell
      title=""
      subtitle=""
      [filterForm]="filters"
      searchId="vol-search"
      searchLabel="Volunteer"
      searchPlaceholder="Name or email…"
      [selects]="selects()"
      [loading]="loading()"
      [error]="error()"
      [page]="currentPage()"
      [pageSize]="result()?.size ?? 20"
      [totalElements]="total()"
      [totalPages]="totalPages()"
      emptyIcon="users"
      emptyTitle="No volunteers yet"
      emptyMessage="Approve an application to create the first volunteer record."
      (applyFilters)="reload(0)"
      (resetFilters)="reset()"
      (pageChange)="reload($event)"
    >
      <table class="data-table">
        <caption class="sr-only">
          Volunteers
        </caption>
        <thead>
          <tr>
            <th scope="col">Volunteer</th>
            <th scope="col">Area</th>
            <th scope="col">Status</th>
            <th scope="col">Joined</th>
            <th scope="col">Hours</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (volunteer of rows(); track volunteer.id) {
            <tr>
              <td>
                <span class="cell-title">{{ volunteer.fullName }}</span>
                <div class="cell-muted">{{ volunteer.email }}</div>
              </td>
              <td class="cell-muted">{{ volunteer.areaOfInterest ?? '—' }}</td>
              <td><app-badge [status]="volunteer.status" /></td>
              <td class="cell-muted nowrap">{{ volunteer.joinedOn }}</td>
              <td class="hours">{{ volunteer.totalHours }}</td>
              <td class="cell-actions">
                @if (store.can('MANAGE_VOLUNTEERS')) {
                  <button
                    type="button"
                    class="row-link row-link--button"
                    (click)="openEditor(volunteer)"
                  >
                    Edit
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-content-list-shell>

    <app-modal
      [open]="editorOpen()"
      [title]="'Edit ' + (selected()?.fullName ?? 'volunteer')"
      description="Update placement, status and logged hours."
      (closed)="editorOpen.set(false)"
    >
      <form [formGroup]="form">
        <app-form-field label="Status" inputId="vol-status">
          <select id="vol-status" formControlName="status">
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ALUMNI">Alumni</option>
          </select>
        </app-form-field>
        <app-form-field label="Area of interest" inputId="vol-area">
          <input id="vol-area" type="text" formControlName="areaOfInterest" />
        </app-form-field>
        <app-form-field
          label="Total hours"
          inputId="vol-hours"
          hint="Logged from attendance sheets."
        >
          <input id="vol-hours" type="number" formControlName="totalHours" min="0" />
        </app-form-field>
        <app-form-field label="Notes" inputId="vol-notes" [maxLength]="1000">
          <textarea id="vol-notes" formControlName="notes" rows="3"></textarea>
        </app-form-field>
      </form>

      <div modal-footer>
        @if (store.can('MANAGE_VOLUNTEERS')) {
          <app-button variant="danger" (pressed)="remove()">Remove</app-button>
        }
        <app-button variant="ghost" (pressed)="editorOpen.set(false)">Cancel</app-button>
        <app-button (pressed)="save()">Save</app-button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .nowrap {
        white-space: nowrap;
      }
      .hours {
        font-variant-numeric: tabular-nums;
        font-weight: 600;
      }
    `,
  ],
})
export class VolunteerListComponent {
  private readonly operations = inject(OperationsAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<Volunteer> | null>(null);
  protected readonly editorOpen = signal(false);
  protected readonly selected = signal<Volunteer | null>(null);

  protected readonly filters = this.fb.nonNullable.group({ q: [''], status: [''] });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
        { value: 'ALUMNI', label: 'Alumni' },
      ],
    },
  ];

  protected readonly form = this.fb.nonNullable.group({
    status: ['ACTIVE'],
    areaOfInterest: [''],
    totalHours: [0],
    notes: [''],
  });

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

  protected openEditor(volunteer: Volunteer): void {
    this.selected.set(volunteer);
    this.form.setValue({
      status: volunteer.status,
      areaOfInterest: volunteer.areaOfInterest ?? '',
      totalHours: volunteer.totalHours,
      notes: volunteer.notes ?? '',
    });
    this.editorOpen.set(true);
  }

  protected save(): void {
    const volunteer = this.selected();
    if (!volunteer) {
      return;
    }
    const value = this.form.getRawValue();
    this.operations
      .updateVolunteer(volunteer.id, {
        status: value.status,
        areaOfInterest: value.areaOfInterest || null,
        totalHours: value.totalHours,
        notes: value.notes || null,
      })
      .subscribe({
        next: () => {
          this.editorOpen.set(false);
          this.toast.success('Volunteer updated');
          this.load(this.currentPage());
        },
        error: (error: ApiError) => this.toast.error('Update failed', error.message),
      });
  }

  protected async remove(): Promise<void> {
    const volunteer = this.selected();
    if (!volunteer) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: `Remove ${volunteer.fullName}?`,
      message: 'The volunteer record is deleted. Their original application remains for audit.',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.operations.deleteVolunteer(volunteer.id).subscribe({
      next: () => {
        this.editorOpen.set(false);
        this.toast.success('Volunteer removed');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.operations
      .volunteers({ q: q || undefined, status: status || undefined, page })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('The volunteer register could not be loaded.');
          return;
        }
        this.result.set(response);
      });
  }
}
