import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { Inquiry } from '../../../core/models/content.models';
import { ApiError, PageResponse } from '../../../core/models/api.models';
import { OperationsAdminService } from '../../../core/services/content-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';

/**
 * Public inquiries.
 *
 * The message body is only rendered when an inquiry is opened, so the list itself does not leak
 * personal contact details into screenshots or shoulder-surfing views. The public submission path
 * is CAPTCHA-verified and rate-limited; spam that slips through can be marked as such here.
 */
@Component({
  selector: 'app-inquiry-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    DatePipe,
    ReactiveFormsModule,
    ContentListShellComponent,
    BadgeComponent,
    ButtonComponent,
    ModalComponent,
    FormFieldComponent,
  ],
  template: `
    <app-page-header
      title="Inquiries"
      subtitle="Messages from the public contact form and partner enquiries."
      eyebrow="Operations"
    />

    <app-content-list-shell
      title=""
      subtitle=""
      [filterForm]="filters"
      searchId="inq-search"
      searchLabel="Search"
      searchPlaceholder="Name, email or subject…"
      [selects]="selects()"
      [loading]="loading()"
      [error]="error()"
      [page]="currentPage()"
      [pageSize]="result()?.size ?? 20"
      [totalElements]="total()"
      [totalPages]="totalPages()"
      emptyIcon="news"
      emptyTitle="No inquiries match those filters"
      emptyMessage="Messages submitted through the public contact form appear here."
      (applyFilters)="reload(0)"
      (resetFilters)="reset()"
      (pageChange)="reload($event)"
    >
      <table class="data-table">
        <caption class="sr-only">
          Inquiries
        </caption>
        <thead>
          <tr>
            <th scope="col">From</th>
            <th scope="col">Subject</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
            <th scope="col">Received</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (inquiry of rows(); track inquiry.id) {
            <tr>
              <td>
                <span class="cell-title">{{ inquiry.fullName }}</span>
                <div class="cell-muted">{{ inquiry.email }}</div>
              </td>
              <td class="subject">{{ inquiry.subject }}</td>
              <td class="cell-muted">{{ inquiry.inquiryType }}</td>
              <td><app-badge [status]="inquiry.status" /></td>
              <td class="cell-muted nowrap">{{ inquiry.createdAt | date: 'd MMM y, HH:mm' }}</td>
              <td class="cell-actions">
                <button type="button" class="row-link row-link--button" (click)="open(inquiry)">
                  Open
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-content-list-shell>

    <app-modal
      [open]="detailOpen()"
      [title]="selected()?.subject ?? 'Inquiry'"
      [description]="(selected()?.fullName ?? '') + ' · ' + (selected()?.email ?? '')"
      size="lg"
      (closed)="detailOpen.set(false)"
    >
      @if (selected(); as inquiry) {
        <dl class="facts">
          <div>
            <dt>Phone</dt>
            <dd>{{ inquiry.phone ?? '—' }}</dd>
          </div>
          <div>
            <dt>Organisation</dt>
            <dd>{{ inquiry.organization ?? '—' }}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{{ inquiry.inquiryType }}</dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>{{ inquiry.createdAt | date: 'd MMM y, HH:mm' }}</dd>
          </div>
          <div>
            <dt>Source IP</dt>
            <dd class="mono">{{ inquiry.ipAddress ?? '—' }}</dd>
          </div>
        </dl>

        <section class="message">
          <h3>Message</h3>
          <p>{{ inquiry.message }}</p>
        </section>

        @if (inquiry.internalNotes) {
          <section class="message">
            <h3>Internal notes</h3>
            <p>{{ inquiry.internalNotes }}</p>
          </section>
        }

        <form [formGroup]="form">
          <div class="row">
            <app-form-field label="Status" inputId="inq-status">
              <select id="inq-status" formControlName="status">
                <option value="NEW">New</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="RESPONDED">Responded</option>
                <option value="CLOSED">Closed</option>
                <option value="SPAM">Spam</option>
              </select>
            </app-form-field>
          </div>
          <app-form-field
            label="Internal notes"
            inputId="inq-notes"
            hint="Staff only. Never paste card details."
            [maxLength]="2000"
          >
            <textarea id="inq-notes" formControlName="internalNotes" rows="3"></textarea>
          </app-form-field>
        </form>

        <div class="reply-hint">
          Reply by email from your mailbox — this system does not send outbound mail on your behalf.
          <a [href]="'mailto:' + inquiry.email + '?subject=Re: ' + inquiry.subject"
            >Open in mail client ↗</a
          >
        </div>
      }

      <div modal-footer>
        <app-button variant="ghost" (pressed)="detailOpen.set(false)">Close</app-button>
        <app-button [loading]="saving()" (pressed)="save()">Save</app-button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .nowrap {
        white-space: nowrap;
      }
      .subject {
        font-weight: 550;
        color: var(--text-heading);
        max-width: 22rem;
      }
      .facts {
        margin: 0 0 var(--space-4);
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr));
        gap: var(--space-3);
        padding: var(--space-4);
        background: var(--surface-muted);
        border-radius: var(--radius-control);
      }
      .facts > div {
        display: grid;
        gap: 0.1rem;
      }
      .facts dt {
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--text-faint);
      }
      .facts dd {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-heading);
      }
      .mono {
        font-family: var(--font-mono);
        font-size: 0.7rem;
      }
      .message {
        margin-bottom: var(--space-4);
      }
      .message h3 {
        margin: 0 0 var(--space-2);
        font-family: var(--font-body);
        font-size: var(--text-sm);
      }
      .message p {
        margin: 0;
        font-size: var(--text-sm);
        line-height: 1.7;
        color: var(--text-body);
        white-space: pre-wrap;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr;
      }
      .reply-hint {
        margin-top: var(--space-3);
        padding: var(--space-3);
        background: var(--info-soft);
        border-radius: var(--radius-sm);
        font-size: var(--text-xs);
        color: var(--info-text-on-soft);
        line-height: 1.6;
      }
      .reply-hint a {
        font-weight: 600;
      }
    `,
  ],
})
export class InquiryListComponent {
  private readonly operations = inject(OperationsAdminService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<Inquiry> | null>(null);
  protected readonly detailOpen = signal(false);
  protected readonly selected = signal<Inquiry | null>(null);

  protected readonly filters = this.fb.nonNullable.group({ q: [''], status: [''] });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'NEW', label: 'New' },
        { value: 'IN_PROGRESS', label: 'In progress' },
        { value: 'RESPONDED', label: 'Responded' },
        { value: 'CLOSED', label: 'Closed' },
        { value: 'SPAM', label: 'Spam' },
      ],
    },
  ];

  protected readonly form = this.fb.nonNullable.group({
    status: ['NEW'],
    internalNotes: [''],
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

  protected open(inquiry: Inquiry): void {
    this.selected.set(inquiry);
    this.form.setValue({ status: inquiry.status, internalNotes: inquiry.internalNotes ?? '' });
    this.detailOpen.set(true);
  }

  protected save(): void {
    const inquiry = this.selected();
    if (!inquiry) {
      return;
    }
    this.saving.set(true);
    const { status, internalNotes } = this.form.getRawValue();
    this.operations
      .updateInquiry(inquiry.id, { status, internalNotes: internalNotes || undefined })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.detailOpen.set(false);
          this.toast.success('Inquiry updated');
          this.load(this.currentPage());
        },
        error: (error: ApiError) => {
          this.saving.set(false);
          this.toast.error('Update failed', error.message);
        },
      });
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.operations
      .inquiries({ q: q || undefined, status: status || undefined, page })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('Inquiries could not be loaded.');
          return;
        }
        this.result.set(response);
      });
  }
}
