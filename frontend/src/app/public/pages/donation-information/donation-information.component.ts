import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SettingsService } from '../../../core/services/settings.service';
import { SeoService } from '../../../core/services/seo.service';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';

/**
 * Donation information.
 *
 * Important product decision: this page does **not** take payments. Donations on this platform
 * are recorded manually by finance after a bank transfer or cash receipt is verified, so the page
 * publishes bank details (only when configured by an administrator) and the verification policy.
 * Card details are never collected or stored anywhere in the system.
 */
@Component({
  selector: 'app-donation-information',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageHeroComponent,
    AlertComponent,
    CtaBandComponent,
    ButtonComponent,
    RichTextComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      eyebrow="Donation information"
      title="Give with confidence"
      subtitle="Bank details, what your contribution funds, and exactly how every donation is recorded and receipted."
    />

    <div class="container section">
      <p class="bank-jump">
        <a href="#bank-information">View official bank account and finance contact ↓</a>
      </p>
      <div class="donation-grid">
        <div class="donation-grid__main">
          <section class="block" aria-labelledby="ways-to-give">
            <h2 id="ways-to-give" class="block__title">Ways to give</h2>
            <ul class="ways">
              <li>
                <h3>Bank transfer</h3>
                <p>
                  Transfer directly to our official account and email the confirmation to our
                  finance team.
                </p>
              </li>
              <li>
                <h3>Cheque or demand draft</h3>
                <p>
                  Payable to the organisation's registered title. Record the cheque number on your
                  covering note.
                </p>
              </li>
              <li>
                <h3>In-kind support</h3>
                <p>
                  Books, uniforms, furniture or equipment. We issue an acknowledgement listing the
                  items received.
                </p>
              </li>
            </ul>
          </section>

          @if (settings().donationInstructions) {
            <section class="block" aria-labelledby="instructions">
              <h2 id="instructions" class="block__title">From our finance team</h2>
              <app-rich-text [content]="settings().donationInstructions" />
            </section>
          }

          <section class="block" aria-labelledby="verification">
            <h2 id="verification" class="block__title">How donations are recorded</h2>
            <ol class="steps">
              <li>
                <span class="steps__num">1</span>
                <div>
                  <h3>You transfer and notify us</h3>
                  <p>Send your transfer reference, amount and date to our finance team.</p>
                </div>
              </li>
              <li>
                <span class="steps__num">2</span>
                <div>
                  <h3>We verify against the bank statement</h3>
                  <p>
                    A finance officer matches the transfer. Until then the donation is marked
                    pending.
                  </p>
                </div>
              </li>
              <li>
                <span class="steps__num">3</span>
                <div>
                  <h3>The donation is verified and receipted</h3>
                  <p>
                    Only verified donations count toward campaign totals. You receive a numbered
                    receipt by email.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section class="block" aria-labelledby="never-store">
            <h2 id="never-store" class="block__title">What we will never ask for</h2>
            <app-alert tone="warning" title="We do not take card details">
              This platform does not have a payment gateway. We will never ask for your card number,
              CVV, PIN or one-time password — not on this site, not by email, and not by phone. If
              you receive such a request, please report it to us immediately.
            </app-alert>
          </section>

          <section class="block" aria-labelledby="policy">
            <h2 id="policy" class="block__title">Refund & recognition policy</h2>
            <ul class="policy">
              <li>
                <strong>Refunds.</strong> A donation made in error can be refunded before it is
                receipted, subject to board policy. Contact us within seven days.
              </li>
              <li>
                <strong>Anonymity.</strong> Donors may request that their name is omitted from
                published acknowledgements. The finance record still exists for audit.
              </li>
              <li>
                <strong>Receipts.</strong> Receipt numbers are issued sequentially. Duplicate or
                altered receipts are not valid.
              </li>
              <li>
                <strong>Zakat & restricted funds.</strong> Restricted contributions are recorded
                against the intended programme and reported separately.
              </li>
            </ul>
          </section>
        </div>

        <aside class="donation-grid__aside" aria-label="Bank details and support">
          <div class="bank-card" id="bank-information">
            <h2 class="bank-card__title">Official bank account</h2>
            @if (bank()) {
              <dl class="bank">
                <div>
                  <dt>Bank</dt>
                  <dd>{{ bank()!.bankName }}</dd>
                </div>
                <div>
                  <dt>Account title</dt>
                  <dd>{{ bank()!.accountTitle }}</dd>
                </div>
                <div>
                  <dt>Account number</dt>
                  <dd class="bank__number">{{ bank()!.accountNumber }}</dd>
                </div>
              </dl>
              <p class="bank-card__note">
                Always confirm these details with our office before a first transfer.
              </p>
            } @else {
              <p class="bank-card__pending">
                Bank details have not yet been published by an administrator. Please contact our
                office to arrange a contribution.
              </p>
            }
            <app-button link="/contact" variant="ghost" block>Contact the finance team</app-button>
          </div>

          <div class="support-card">
            <h2 class="support-card__title">Not sure where to start?</h2>
            <p>
              If you would rather sponsor a specific classroom, fund a teacher's salary or cover
              exam fees, tell us and we will match it to a programme.
            </p>
            <a routerLink="/campaigns" class="support-card__link">See open campaigns →</a>
            <a routerLink="/financial-transparency" class="support-card__link"
              >Read our financials →</a
            >
          </div>
        </aside>
      </div>
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Other ways to help"
        title="Not in a position to give?"
        body="Volunteering your time is just as valuable. Tutoring, reading support and sports coaching all need help."
        primaryLabel="Volunteer with us"
        primaryLink="/volunteer"
        secondaryLabel="Partner with us"
        secondaryLink="/partner"
      />
    </div>
  `,
  styles: [
    `
      .donation-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 21rem;
        gap: clamp(24px, 4vw, 48px);
        align-items: start;
      }
      .donation-grid__aside {
        position: sticky;
        top: 6.5rem;
        display: grid;
        gap: var(--space-4);
      }
      .block {
        margin-bottom: var(--space-8);
      }
      .block:last-child {
        margin-bottom: 0;
      }
      .block__title {
        margin: 0 0 var(--space-4);
        font-size: var(--fs-h2);
      }
      .ways {
        display: grid;
        gap: var(--space-4);
        margin: 0;
        padding: 0;
        list-style: none;
        grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
      }
      .ways li,
      .steps li {
        padding: var(--space-4);
        background: var(--surface-raised);
        border: var(--card-border);
        border-radius: var(--radius-card);
      }
      .bank-jump {
        margin: 0 0 var(--space-4);
        font-weight: 600;
      }
      #bank-information {
        scroll-margin-top: calc(var(--header-height) + 24px);
      }
      .ways h3,
      .steps h3 {
        margin: 0 0 var(--s-1);
        font-family: var(--font-body);
        font-size: var(--text-md);
      }
      .ways p,
      .steps p {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
        line-height: 1.6;
      }
      .steps {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: var(--space-4);
        counter-reset: step;
      }
      .steps li {
        display: flex;
        gap: var(--space-3);
        align-items: flex-start;
      }
      .steps__num {
        display: grid;
        place-items: center;
        flex: none;
        width: 2rem;
        height: 2rem;
        border-radius: 50%;
        background: var(--brand-primary);
        color: var(--text-inverse);
        font-size: var(--text-sm);
        font-weight: 700;
      }
      .policy {
        margin: 0;
        padding-left: var(--s-5);
        display: grid;
        gap: var(--space-3);
        font-size: var(--text-sm);
        color: var(--text-body);
        line-height: 1.65;
      }
      .policy strong {
        color: var(--text-heading);
      }
      .bank-card,
      .support-card {
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .bank-card {
        display: grid;
        gap: var(--space-3);
      }
      .bank-card__title,
      .support-card__title {
        margin: 0;
        font-size: var(--fs-h4);
      }
      .bank {
        margin: 0;
        display: grid;
        gap: var(--space-2);
      }
      .bank > div {
        display: flex;
        justify-content: space-between;
        gap: var(--space-2);
        font-size: var(--text-sm);
      }
      .bank dt {
        color: var(--text-muted);
      }
      .bank dd {
        margin: 0;
        font-weight: 550;
        text-align: right;
        overflow-wrap: anywhere;
        min-width: 0;
        color: var(--text-heading);
      }
      .bank__number {
        font-family: var(--font-body);
        letter-spacing: 0.02em;
      }
      .bank-card__note {
        margin: 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
        line-height: 1.5;
      }
      .bank-card__pending {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
        line-height: 1.6;
      }
      .support-card {
        display: grid;
        gap: var(--space-2);
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .support-card p {
        margin: 0 0 var(--space-2);
        line-height: 1.65;
      }
      .support-card__link {
        font-weight: 600;
        font-size: var(--text-sm);
        text-decoration: none;
      }
      @media (max-width: 900px) {
        .donation-grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .donation-grid__aside {
          position: static;
        }
      }
    `,
  ],
})
export class DonationInformationComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);

  protected readonly settings = this.settingsService.settings;

  protected readonly bank = computed(() => {
    const settings = this.settings();
    if (!settings.bankName || !settings.accountTitle || !settings.accountNumber) {
      return null;
    }
    return {
      bankName: settings.bankName,
      accountTitle: settings.accountTitle,
      accountNumber: settings.accountNumber,
    };
  });

  constructor() {
    this.seo.apply({
      title: 'Donation information',
      description:
        'How to support our work: bank details, verification process and our policy on card details and donor privacy.',
      path: '/donation-information',
    });
  }
}
