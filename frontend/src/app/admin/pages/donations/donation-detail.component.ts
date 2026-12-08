import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Donation } from '../../../core/models/content.models';
import { ApiError } from '../../../core/models/api.models';
import { DonationAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

/**
 * Donation detail.
 *
 * <p>The immutable rule is enforced by the API: once verified, a donation's amount and attribution
 * cannot be edited. This screen therefore offers verification, rejection, refund and receipt
 * actions — never an edit form — because editing a verified figure would undermine the audit trail.
 */
@Component({
  selector: 'app-donation-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    PageHeaderComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
  ],
  template: `
    @if (loading()) {
      <app-skeleton height="3rem" width="18rem" />
      <div style="margin-top: 1.5rem">
        <app-skeleton height="18rem" radius="var(--radius-card)" />
      </div>
    } @else if (donation(); as entry) {
      <app-page-header
        [title]="entry.currency + ' ' + (entry.amount | number: '1.0-2')"
        [subtitle]="entry.referenceNumber"
        eyebrow="Donation"
      >
        <app-button variant="ghost" size="sm" link="/admin/donations">← Register</app-button>
        @if (store.can('MANAGE_DONATIONS')) {
          @if (entry.status === 'PENDING') {
            <app-button variant="ghost" size="sm" (pressed)="reject(entry)">Reject</app-button>
            <app-button size="sm" (pressed)="verify(entry)">Verify donation</app-button>
          }
          @if (entry.status === 'VERIFIED' && !entry.receiptNumber) {
            <app-button size="sm" variant="secondary" (pressed)="issueReceipt(entry)"
              >Issue receipt</app-button
            >
          }
          @if (entry.status === 'VERIFIED') {
            <app-button variant="ghost" size="sm" (pressed)="refund(entry)"
              >Record a refund</app-button
            >
          }
        }
      </app-page-header>

      @if (entry.status === 'PENDING') {
        <app-alert tone="warning" title="Pending verification">
          This donation is not counted in any published total. Verify it only after matching the
          reference against the bank statement.
        </app-alert>
      }
      @if (entry.status === 'REJECTED') {
        <app-alert tone="danger" title="Rejected">
          {{ entry.rejectionReason || 'No reason recorded.' }}
        </app-alert>
      }
      @if (entry.status === 'VERIFIED') {
        <app-alert tone="success" title="Verified">
          Confirmed{{ entry.verifiedAt ? ' on ' + (entry.verifiedAt | date: 'd MMMM y') : '' }}.
          This record is now immutable — corrections must be made through a refund and a new record.
        </app-alert>
      }

      <div class="detail-grid">
        <section class="card">
          <h2 class="card__title">Donor</h2>
          <dl class="facts">
            <div>
              <dt>Name</dt>
              <dd>{{ entry.donor.anonymous ? 'Anonymous donor' : entry.donor.fullName }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{{ entry.donor.email ?? '—' }}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{{ entry.donor.phone ?? '—' }}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{{ entry.donor.address ?? '—' }}</dd>
            </div>
            <div>
              <dt>Published as</dt>
              <dd>{{ entry.donor.anonymous ? 'Anonymous' : 'Named' }}</dd>
            </div>
          </dl>
        </section>

        <section class="card">
          <h2 class="card__title">Contribution</h2>
          <dl class="facts">
            <div>
              <dt>Amount</dt>
              <dd class="strong">{{ entry.currency }} {{ entry.amount | number: '1.0-2' }}</dd>
            </div>
            <div>
              <dt>Method</dt>
              <dd>{{ humanise(entry.paymentMethod) }}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd class="mono">{{ entry.transactionReference ?? '—' }}</dd>
            </div>
            <div>
              <dt>Date received</dt>
              <dd>{{ entry.donationDate | date: 'd MMM y' }}</dd>
            </div>
            <div>
              <dt>Campaign</dt>
              <dd>{{ entry.campaignTitle ?? 'General fund' }}</dd>
            </div>
          </dl>
        </section>

        <section class="card">
          <h2 class="card__title">Status</h2>
          <dl class="facts">
            <div>
              <dt>Status</dt>
              <dd><app-badge [status]="entry.status" /></dd>
            </div>
            <div>
              <dt>Verified on</dt>
              <dd>{{ entry.verifiedAt ? (entry.verifiedAt | date: 'd MMM y, HH:mm') : '—' }}</dd>
            </div>
            <div>
              <dt>Receipt number</dt>
              <dd class="mono">{{ entry.receiptNumber ?? 'Not issued' }}</dd>
            </div>
            <div>
              <dt>Receipt issued</dt>
              <dd>{{ entry.receiptIssuedAt ? (entry.receiptIssuedAt | date: 'd MMM y') : '—' }}</dd>
            </div>
            <div>
              <dt>Recorded</dt>
              <dd>{{ entry.createdAt | date: 'd MMM y, HH:mm' }}</dd>
            </div>
          </dl>
        </section>

        @if (entry.notes) {
          <section class="card card--wide">
            <h2 class="card__title">Internal notes</h2>
            <p class="notes">{{ entry.notes }}</p>
          </section>
        }
      </div>
    }
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(19rem, 100%), 1fr));
        gap: var(--space-4);
        align-items: start;
      }
      .card {
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .card--wide {
        grid-column: 1 / -1;
      }
      .card__title {
        margin: 0 0 var(--space-3);
        font-size: 1rem;
      }
      .facts {
        margin: 0;
        display: grid;
        gap: var(--space-2);
      }
      .facts > div {
        display: flex;
        justify-content: space-between;
        gap: var(--space-3);
        font-size: var(--text-sm);
      }
      .facts dt {
        color: var(--text-faint);
        font-size: var(--text-xs);
        flex: none;
      }
      .facts dd {
        margin: 0;
        text-align: right;
        color: var(--text-heading);
        overflow-wrap: anywhere;
      }
      .strong {
        font-weight: 650;
        color: var(--text-strong);
      }
      .mono {
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .notes {
        margin: 0;
        font-size: var(--text-sm);
        line-height: 1.65;
        color: var(--text-body);
        white-space: pre-wrap;
      }
    `,
  ],
})
export class DonationDetailComponent {
  private readonly donations = inject(DonationAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly donation = signal<Donation | null>(null);
  protected readonly humanise = humanise;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = Number(params.get('id'));
      if (Number.isFinite(id) && id > 0) {
        this.load(id);
      }
    });
  }

  protected async verify(donation: Donation): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Verify this donation?',
      message: `${donation.currency} ${donation.amount.toLocaleString()} will be counted as verified income and the record becomes immutable. Confirm the reference matches the bank statement first.`,
      confirmLabel: 'Verify',
    });
    if (!confirmed) {
      return;
    }
    this.donations.verify(donation.id).subscribe({
      next: (updated) => {
        this.donation.set(updated);
        this.toast.success('Donation verified');
      },
      error: (error: ApiError) => this.toast.error('Verification failed', error.message),
    });
  }

  protected async reject(donation: Donation): Promise<void> {
    const reason = window.prompt('Reason for rejection (recorded in the audit log):');
    if (!reason || reason.trim().length < 4) {
      return;
    }
    this.donations.reject(donation.id, reason.trim()).subscribe({
      next: (updated) => {
        this.donation.set(updated);
        this.toast.success('Donation rejected');
      },
      error: (error: ApiError) => this.toast.error('Could not reject', error.message),
    });
  }

  protected async refund(donation: Donation): Promise<void> {
    const reason = window.prompt('Reason for the refund (recorded in the audit log):');
    if (!reason || reason.trim().length < 4) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: 'Record a refund?',
      message:
        'The donation stops counting toward campaign totals. The original record is retained for audit, marked refunded.',
      confirmLabel: 'Record refund',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.donations.refund(donation.id, reason.trim()).subscribe({
      next: (updated) => {
        this.donation.set(updated);
        this.toast.success('Refund recorded');
      },
      error: (error: ApiError) => this.toast.error('Could not record the refund', error.message),
    });
  }

  protected issueReceipt(donation: Donation): void {
    this.donations.issueReceipt(donation.id).subscribe({
      next: (updated) => {
        this.donation.set(updated);
        this.toast.success('Receipt issued', `Number ${updated.receiptNumber ?? ''}`);
      },
      error: (error: ApiError) => this.toast.error('Could not issue a receipt', error.message),
    });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.donations
      .get(id)
      .pipe(catchError(() => of(null)))
      .subscribe((donation) => {
        this.loading.set(false);
        if (!donation) {
          this.toast.error('Donation not found');
          void this.router.navigate(['/admin/donations']);
          return;
        }
        this.donation.set(donation);
      });
  }
}

function humanise(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
