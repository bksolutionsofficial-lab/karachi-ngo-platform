import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { AuditEntry } from '../../../core/models/admin.models';
import { PageResponse } from '../../../core/models/api.models';
import { AdminInsightsService } from '../../../core/services/admin.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ContentListShellComponent } from '../../components/content-list-shell.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { downloadCsv } from '../users/user-list.component';

/**
 * Audit log.
 *
 * Read-only by design — there is no delete or edit endpoint for audit entries anywhere in the API.
 * The filters mirror the server's query parameters so an investigator can reconstruct a sequence of
 * events by module, action, actor and time window.
 */
@Component({
  selector: 'app-audit-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    DatePipe,
    ReactiveFormsModule,
    ContentListShellComponent,
    ButtonComponent,
    FormFieldComponent,
    AlertComponent,
  ],
  template: `
    <app-page-header
      title="Audit log"
      subtitle="Every administrative action, append-only. Entries are never modified or deleted."
      eyebrow="Security"
    >
      <app-button variant="ghost" size="sm" (pressed)="exportCsv()">Export page as CSV</app-button>
    </app-page-header>

    <app-alert tone="info" title="Append-only by construction">
      The audit table has no update or delete path in the application, and the database user is
      granted only INSERT and SELECT on it. This screen can therefore be trusted as a record.
    </app-alert>

    <form [formGroup]="filters" class="filters" (ngSubmit)="reload(0)" role="search">
      <app-form-field label="Module" inputId="audit-module">
        <input
          id="audit-module"
          type="text"
          formControlName="module"
          placeholder="e.g. USER, DONATION"
        />
      </app-form-field>
      <app-form-field label="Action" inputId="audit-action">
        <input
          id="audit-action"
          type="text"
          formControlName="action"
          placeholder="e.g. USER_SUSPENDED"
        />
      </app-form-field>
      <app-form-field label="Actor user id" inputId="audit-actor">
        <input id="audit-actor" type="number" formControlName="actorUserId" min="1" />
      </app-form-field>
      <app-form-field label="From" inputId="audit-from">
        <input id="audit-from" type="date" formControlName="from" />
      </app-form-field>
      <app-form-field label="To" inputId="audit-to">
        <input id="audit-to" type="date" formControlName="to" />
      </app-form-field>
      <div class="filters__actions">
        <app-button type="submit" variant="ghost" size="sm">Apply</app-button>
        <app-button variant="quiet" size="sm" (pressed)="reset()">Reset</app-button>
      </div>
    </form>

    <app-content-list-shell
      title=""
      subtitle=""
      [loading]="loading()"
      [error]="error()"
      [page]="currentPage()"
      [pageSize]="result()?.size ?? 50"
      [totalElements]="total()"
      [totalPages]="totalPages()"
      emptyIcon="document"
      emptyTitle="No audit entries match those filters"
      emptyMessage="Try widening the date range or clearing the module filter."
      (pageChange)="reload($event)"
    >
      <table class="data-table">
        <caption class="sr-only">
          Audit entries
        </caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Actor</th>
            <th scope="col">Module</th>
            <th scope="col">Action</th>
            <th scope="col">Summary</th>
            <th scope="col">IP</th>
          </tr>
        </thead>
        <tbody>
          @for (entry of rows(); track entry.id) {
            <tr>
              <td class="nowrap time">{{ entry.createdAt | date: 'd MMM y, HH:mm:ss' }}</td>
              <td class="cell-muted">{{ entry.actorEmail ?? 'System' }}</td>
              <td>
                <span class="module-chip">{{ entry.module }}</span>
              </td>
              <td class="mono">{{ entry.action }}</td>
              <td class="summary">{{ entry.summary }}</td>
              <td class="mono cell-muted">{{ entry.ipAddress ?? '—' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </app-content-list-shell>
  `,
  styles: [
    `
      .filters {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr)) auto;
        gap: var(--space-3);
        align-items: start;
        padding: var(--space-4) var(--space-5) var(--space-1);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        margin-bottom: var(--space-5);
      }
      .filters app-form-field {
        margin-bottom: var(--space-4);
      }
      .filters__actions {
        display: flex;
        gap: var(--space-2);
        padding-top: 1.65rem;
      }
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .nowrap {
        white-space: nowrap;
      }
      .time {
        font-variant-numeric: tabular-nums;
        color: var(--text-muted);
        font-size: var(--text-xs);
      }
      .mono {
        font-family: var(--font-mono);
        font-size: 0.68rem;
      }
      .module-chip {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        background: var(--surface-muted);
        color: var(--text-muted);
        padding: 0.1rem 0.4rem;
        border-radius: var(--radius-sm);
      }
      .summary {
        min-width: 18rem;
        max-width: 34rem;
      }
      @media (max-width: 1100px) {
        .filters {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .filters__actions {
          grid-column: span 3;
          padding-top: 0;
        }
      }
      @media (max-width: 640px) {
        .filters {
          grid-template-columns: 1fr 1fr;
        }
        .filters__actions {
          grid-column: span 2;
        }
      }
    `,
  ],
})
export class AuditLogComponent {
  private readonly insights = inject(AdminInsightsService);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<AuditEntry> | null>(null);

  protected readonly filters = this.fb.nonNullable.group({
    module: [''],
    action: [''],
    actorUserId: [''],
    from: [''],
    to: [''],
  });

  protected readonly rows = computed(() => this.result()?.content ?? []);
  protected readonly total = computed(() => this.result()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.result()?.page ?? 0);
  protected readonly totalPages = computed(() => this.result()?.totalPages ?? 1);

  constructor() {
    this.reload(0);
  }

  protected reload(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { module, action, actorUserId, from, to } = this.filters.getRawValue();
    this.insights
      .auditLogs({
        module: module || undefined,
        action: action || undefined,
        actorUserId: actorUserId ? Number(actorUserId) : undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: 50,
      })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('The audit log could not be loaded.');
          return;
        }
        this.result.set(response);
      });
  }

  protected reset(): void {
    this.filters.reset({ module: '', action: '', actorUserId: '', from: '', to: '' });
    this.reload(0);
  }

  protected exportCsv(): void {
    const rows = this.rows();
    const header = [
      'id',
      'createdAt',
      'actorUserId',
      'actorEmail',
      'module',
      'action',
      'summary',
      'ipAddress',
    ];
    const body = rows.map((entry) =>
      [
        entry.id,
        entry.createdAt,
        entry.actorUserId ?? '',
        entry.actorEmail ?? '',
        entry.module,
        entry.action,
        entry.summary,
        entry.ipAddress ?? '',
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(','),
    );
    downloadCsv(
      [header.join(','), ...body].join('\n'),
      `audit-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  }
}
