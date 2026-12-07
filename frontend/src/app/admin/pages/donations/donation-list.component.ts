import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Donation, FinancialSummary } from '../../../core/models/content.models';
import { ApiError, DonationStatus, PageResponse } from '../../../core/models/api.models';
import { DonationAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { downloadCsv } from '../users/user-list.component';

const STATUSES: DonationStatus[] = ['PENDING', 'VERIFIED', 'REJECTED', 'REFUNDED'];

/**
 * Donation register.
 *
 * <p>The central financial control of the platform: donations are entered manually and start in
 * PENDING, and only a VERIFIED record counts toward a campaign total. Verification is a separate,
 * confirmed action — a single click cannot turn an unverified transfer into reported income.
 *
 * <p>The summary figures are server aggregates, not sums computed from the visible page, so they
 * stay correct across pagination and filters.
 */
@Component({
  selector: 'app-donation-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    ContentListShellComponent,
    ButtonComponent,
    BadgeComponent,
    AlertComponent,
    StatCardComponent,
  ],
  templateUrl: './donation-list.component.html',
  styleUrl: './donation-list.component.scss',
})
export class DonationListComponent {
  private readonly donations = inject(DonationAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<Donation> | null>(null);
  protected readonly summary = signal<FinancialSummary | null>(null);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    status: [''],
    from: [''],
    to: [''],
  });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        ...STATUSES.map((status) => ({ value: status, label: humanise(status) })),
      ],
    },
  ];

  protected readonly rows = computed(() => this.result()?.content ?? []);
  protected readonly total = computed(() => this.result()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.result()?.page ?? 0);
  protected readonly totalPages = computed(() => this.result()?.totalPages ?? 1);
  protected readonly canVerify = computed(() => this.store.can('MANAGE_DONATIONS'));

  constructor() {
    this.load(0);
    this.loadSummary();
  }

  protected reload(page: number): void {
    this.load(page);
  }

  protected reset(): void {
    this.filters.reset({ q: '', status: '', from: '', to: '' });
    this.load(0);
  }

  protected async verify(donation: Donation): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Verify this donation?',
      message: `Confirm that ${donation.amount.toLocaleString()} ${donation.currency} from ${donation.donor.fullName} matches a real receipt in the bank statement. Verified donations count toward campaign totals and cannot be edited.`,
      confirmLabel: 'Verify donation',
    });
    if (!confirmed) {
      return;
    }
    this.donations.verify(donation.id).subscribe({
      next: () => {
        this.toast.success(
          'Donation verified',
          'The campaign total now includes this contribution.',
        );
        this.load(this.currentPage());
        this.loadSummary();
      },
      error: (error: ApiError) => this.toast.error('Verification failed', error.message),
    });
  }

  protected async reject(donation: Donation): Promise<void> {
    const reason = window.prompt(
      'Why is this donation being rejected? This is recorded in the audit log.',
    );
    if (!reason || reason.trim().length < 4) {
      return;
    }
    this.donations.reject(donation.id, reason.trim()).subscribe({
      next: () => {
        this.toast.success('Donation rejected');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Could not reject', error.message),
    });
  }

  protected issueReceipt(donation: Donation): void {
    this.donations.issueReceipt(donation.id).subscribe({
      next: (updated) => {
        this.toast.success('Receipt issued', `Receipt ${updated.receiptNumber ?? ''} recorded.`);
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Could not issue a receipt', error.message),
    });
  }

  protected exportCsv(): void {
    const { from, to, status } = this.filters.getRawValue();
    this.exporting.set(true);
    this.donations
      .exportCsv({ from: from || undefined, to: to || undefined, status: status || undefined })
      .subscribe({
        next: (csv) => {
          this.exporting.set(false);
          downloadCsv(csv, `donations-${new Date().toISOString().slice(0, 10)}.csv`);
          this.toast.success('Export ready', 'The filtered register has been downloaded.');
        },
        error: (error: ApiError) => {
          this.exporting.set(false);
          this.toast.error('Export failed', error.message);
        },
      });
  }

  protected humanise = humanise;

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status, from, to } = this.filters.getRawValue();
    this.donations
      .list({
        q: q || undefined,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
      })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('The donation register could not be loaded.');
          return;
        }
        this.result.set(response);
      });
  }

  private loadSummary(): void {
    this.donations
      .summary()
      .pipe(catchError(() => of(null)))
      .subscribe((summary) => this.summary.set(summary));
  }
}

function humanise(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
