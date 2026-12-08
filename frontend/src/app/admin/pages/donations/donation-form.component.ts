import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Campaign } from '../../../core/models/content.models';
import { ApiError, PaymentMethod } from '../../../core/models/api.models';
import {
  DonationAdminService,
  ProgrammeAdminService,
} from '../../../core/services/content-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';

const PAYMENT_METHODS: PaymentMethod[] = [
  'BANK_TRANSFER',
  'CASH',
  'CHEQUE',
  'MOBILE_WALLET',
  'ONLINE_GATEWAY',
  'OTHER',
];

/**
 * Record a donation manually.
 *
 * <p>Deliberate constraints, mirrored in the backend:
 *  - The record is created PENDING; verification happens later, on the detail screen.
 *  - No card fields exist anywhere in this form. A card number typed into the notes is rejected by
 *    the server and by a client-side guard here, because storing card data would put the
 *    organisation out of PCI scope compliance.
 *  - The donor is captured as discrete fields so anonymous donations can still be receipted.
 */
@Component({
  selector: 'app-donation-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-page-header
      title="Record a donation"
      subtitle="Enter what was actually received. The record starts as pending until finance verifies it."
      eyebrow="Finance"
    >
      <app-button variant="ghost" size="sm" link="/admin/donations">← Register</app-button>
    </app-page-header>

    <app-alert tone="warning" title="Never enter card details">
      This system does not process payments and must never store card numbers, CVVs, PINs or
      one-time passwords. Record only the bank reference or cheque number.
    </app-alert>

    @if (error()) {
      <app-alert tone="danger" title="Could not save the donation">{{ error() }}</app-alert>
    }

    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="form-layout">
        <div class="form-main">
          <fieldset class="panel">
            <legend class="panel__legend">Donor</legend>

            <label class="check">
              <input type="checkbox" formControlName="anonymous" />
              <span>
                <strong>Anonymous donation</strong>
                <span class="check__note"
                  >The name is not published. It is still stored for audit.</span
                >
              </span>
            </label>

            <app-form-field label="Donor name" inputId="don-name" [required]="true">
              <input id="don-name" type="text" formControlName="donorName" autocomplete="name" />
            </app-form-field>

            <div class="row">
              <app-form-field
                label="Email (optional)"
                inputId="don-email"
                hint="Used to send the receipt."
              >
                <input
                  id="don-email"
                  type="email"
                  formControlName="donorEmail"
                  autocomplete="email"
                />
              </app-form-field>
              <app-form-field label="Phone (optional)" inputId="don-phone">
                <input id="don-phone" type="tel" formControlName="donorPhone" autocomplete="tel" />
              </app-form-field>
            </div>

            <app-form-field label="Donor address (optional)" inputId="don-address">
              <textarea id="don-address" formControlName="donorAddress" rows="2"></textarea>
            </app-form-field>
          </fieldset>

          <fieldset class="panel">
            <legend class="panel__legend">Contribution</legend>

            <div class="row">
              <app-form-field label="Amount" inputId="don-amount" [required]="true">
                <input id="don-amount" type="number" formControlName="amount" min="1" step="0.01" />
              </app-form-field>
              <app-form-field label="Currency" inputId="don-currency" [required]="true">
                <select id="don-currency" formControlName="currency">
                  <option value="PKR">PKR — Pakistani rupee</option>
                  <option value="USD">USD — US dollar</option>
                  <option value="GBP">GBP — Pound sterling</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="AED">AED — UAE dirham</option>
                </select>
              </app-form-field>
            </div>

            <div class="row">
              <app-form-field label="Payment method" inputId="don-method" [required]="true">
                <select id="don-method" formControlName="paymentMethod">
                  @for (method of methods; track method) {
                    <option [value]="method">{{ humanise(method) }}</option>
                  }
                </select>
              </app-form-field>
              <app-form-field
                label="Date received"
                inputId="don-date"
                [required]="true"
                hint="Not today's date unless it is."
              >
                <input id="don-date" type="date" formControlName="donationDate" />
              </app-form-field>
            </div>

            <app-form-field
              label="Transaction or cheque reference"
              inputId="don-ref"
              [required]="true"
              hint="The bank reference, cheque number or wallet transaction id you will verify against."
            >
              <input id="don-ref" type="text" formControlName="transactionReference" />
            </app-form-field>

            <app-form-field
              label="Campaign (optional)"
              inputId="don-campaign"
              hint="Leave blank for general funds."
            >
              <select id="don-campaign" formControlName="campaignId">
                <option value="">General fund</option>
                @for (campaign of campaigns(); track campaign.id) {
                  <option [value]="campaign.id.toString()">{{ campaign.title }}</option>
                }
              </select>
            </app-form-field>

            <app-form-field
              label="Internal notes"
              inputId="don-notes"
              hint="Visible to staff only. Do not paste bank statements or card data."
              [maxLength]="1000"
            >
              <textarea id="don-notes" formControlName="notes" rows="3"></textarea>
            </app-form-field>
          </fieldset>
        </div>

        <aside class="form-aside">
          <div class="aside-card">
            <h2 class="aside-card__title">What happens next</h2>
            <ol class="steps">
              <li>Saved as <strong>pending</strong> — it does not affect any published total.</li>
              <li>Finance matches it against the bank statement.</li>
              <li>On verification it is counted and a receipt number can be issued.</li>
            </ol>
          </div>

          <div class="aside-card">
            <h2 class="aside-card__title">Card safety</h2>
            <p class="aside-card__note">
              If a donor gives you card details, do not store them here. Ask them to transfer, or
              use the official channel and record only the resulting reference.
            </p>
          </div>
        </aside>
      </div>

      <div class="actions">
        <app-button type="submit" size="lg" [loading]="saving()">Save as pending</app-button>
        <app-button variant="ghost" link="/admin/donations">Cancel</app-button>
      </div>
    </form>
  `,
  styles: [
    `
      app-alert {
        display: block;
        margin-bottom: var(--space-5);
      }
      .form-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 19rem;
        gap: var(--space-5);
        align-items: start;
      }
      .form-main {
        display: grid;
        gap: var(--space-4);
      }
      .panel {
        margin: 0;
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .panel__legend {
        padding: 0 var(--space-2);
        font-family: var(--font-display);
        font-size: 1.05rem;
        font-weight: 600;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-4);
      }
      .check {
        display: flex;
        gap: var(--space-2);
        align-items: flex-start;
        padding: var(--space-3);
        margin-bottom: var(--space-4);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-control);
        font-size: var(--text-sm);
        cursor: pointer;
      }
      .check input {
        margin-top: 0.2rem;
        accent-color: var(--brand-primary);
        flex: none;
      }
      .check strong {
        display: block;
        color: var(--text-strong);
        font-weight: 600;
      }
      .check__note {
        display: block;
        font-size: var(--text-xs);
        color: var(--text-faint);
        margin-top: 0.1rem;
      }
      .form-aside {
        display: grid;
        gap: var(--space-4);
        position: sticky;
        top: 5.5rem;
      }
      .aside-card {
        padding: var(--space-4);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .aside-card__title {
        margin: 0 0 var(--space-3);
        font-family: var(--font-body);
        font-size: var(--text-sm);
        font-weight: 650;
      }
      .aside-card__note {
        margin: 0;
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .steps {
        margin: 0;
        padding-left: 1.1rem;
        display: grid;
        gap: var(--space-2);
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-3);
        margin-top: var(--space-5);
      }
      @media (max-width: 1024px) {
        .form-layout {
          grid-template-columns: 1fr;
        }
        .form-aside {
          position: static;
        }
      }
      @media (max-width: 560px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DonationFormComponent {
  private readonly donations = inject(DonationAdminService);
  private readonly programmes = inject(ProgrammeAdminService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly methods = PAYMENT_METHODS;
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly campaigns = signal<Campaign[]>([]);
  protected readonly humanise = humanise;

  protected readonly form = this.fb.nonNullable.group({
    anonymous: [false],
    donorName: ['', [Validators.required, Validators.maxLength(160)]],
    donorEmail: ['', [Validators.email, Validators.maxLength(160)]],
    donorPhone: ['', [Validators.maxLength(30)]],
    donorAddress: ['', [Validators.maxLength(400)]],
    amount: [null as number | null, [Validators.required, Validators.min(1)]],
    currency: ['PKR', [Validators.required]],
    paymentMethod: ['BANK_TRANSFER' as PaymentMethod, [Validators.required]],
    donationDate: [today(), [Validators.required]],
    transactionReference: ['', [Validators.required, Validators.maxLength(120)]],
    campaignId: [''],
    notes: ['', [Validators.maxLength(1000)]],
  });

  protected readonly hasCampaigns = computed(() => this.campaigns().length > 0);

  constructor() {
    this.programmes
      .campaigns({ status: 'PUBLISHED' })
      .pipe(catchError(() => of(null)))
      .subscribe((page) => this.campaigns.set(page?.content ?? []));
  }

  protected submit(): void {
    this.error.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    if (looksLikeCardNumber(value.notes) || looksLikeCardNumber(value.transactionReference)) {
      this.error.set(
        'The notes or reference look like they contain card details. Remove them — this system must never store card data.',
      );
      return;
    }

    this.saving.set(true);
    this.donations
      .create({
        donor: {
          fullName: value.donorName,
          email: value.donorEmail || null,
          phone: value.donorPhone || null,
          address: value.donorAddress || null,
          anonymous: value.anonymous,
        },
        amount: value.amount,
        currency: value.currency,
        paymentMethod: value.paymentMethod,
        donationDate: value.donationDate,
        transactionReference: value.transactionReference,
        campaignId: value.campaignId ? Number(value.campaignId) : null,
        notes: value.notes || null,
      })
      .subscribe({
        next: (donation) => {
          this.saving.set(false);
          this.toast.success('Donation recorded', 'It is pending verification.');
          void this.router.navigate(['/admin/donations', donation.id]);
        },
        error: (error: ApiError) => {
          this.saving.set(false);
          for (const detail of error.fieldErrors ?? []) {
            this.form.get(detail.field)?.setErrors({ server: detail.message });
          }
          this.error.set(error.message || 'The donation could not be recorded.');
        },
      });
  }
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** 13–19 digit runs (allowing spaces/dashes) are treated as suspected card data. */
function looksLikeCardNumber(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return /\b\d{13,19}\b/.test(value.replace(/[\s-]/g, ''));
}

export function humanise(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
