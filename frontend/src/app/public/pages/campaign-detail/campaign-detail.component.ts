import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Campaign } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { EditorialBodyComponent } from '../../components/editorial-body/editorial-body.component';
import { fallbackPhoto } from '../../utils/photo-fallback';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

/**
 * Campaign detail with a full progress panel.
 *
 * The "how to give" block renders only the bank details an administrator has actually filled in;
 * empty fields are hidden so the page never displays a placeholder account number.
 */
@Component({
  selector: 'app-campaign-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    PageHeroComponent,
    RichTextComponent,
    EditorialBodyComponent,
    SkeletonComponent,
    NotFoundComponent,
    AlertComponent,
    DetailLayoutComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section">
        <app-skeleton height="2.6rem" width="min(26rem, 100%)" />
      </div>
    } @else if (missing()) {
      <app-not-found />
    } @else {
      <app-page-hero
        eyebrow="Campaign"
        [title]="campaign()!.title"
        [subtitle]="campaign()!.shortDescription ?? ''"
        [imageUrl]="campaign()!.coverImageUrl"
        [imageAlt]="campaign()!.title"
        [editorial]="true"
        [crumbs]="crumbs()"
        [fallbackImageUrl]="photo().url"
        [fallbackImageAlt]="photo().alt"
      />

      <app-detail-layout
        [ctaTitle]="closed() ? 'Campaign closed' : 'Contribute to this campaign'"
        [ctaBody]="
          closed()
            ? 'Explore other campaigns to find ways to support our work.'
            : 'Every contribution is recorded and verified before it updates fundraising progress.'
        "
        [actions]="actions()"
        backLink="/campaigns"
        backLabel="All campaigns"
        railLabel="Campaign progress"
      >
        <div class="campaign-body">
          <app-editorial-body [content]="campaign()!.descriptionHtml" />

          @if (!closed() && settings().donationInstructions) {
            <section class="give" aria-labelledby="give-title">
              <h2 class="give__title" id="give-title">How to contribute</h2>
              <app-rich-text [content]="settings().donationInstructions" />
            </section>
          }
        </div>

        <div class="progress-card" aside>
          <p class="progress-card__eyebrow">Verified so far</p>
          @if (campaign()!.raisedAmount >= 0) {
            <p class="progress-card__raised">
              {{ campaign()!.currency }} {{ campaign()!.raisedAmount | number: '1.0-0' }}
            </p>
            <p class="progress-card__goal">
              of {{ campaign()!.currency }} {{ campaign()!.goalAmount | number: '1.0-0' }} goal
            </p>
          } @else {
            <p class="progress-card__goal">No verified contributions recorded yet</p>
          }

          <div
            class="progress-card__meter"
            role="progressbar"
            [attr.aria-valuenow]="percent()"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-label]="'Fundraising progress: ' + percent() + ' percent'"
          >
            <span class="progress-card__fill" [style.width.%]="percent()"></span>
          </div>
          <p class="progress-card__percent">{{ percent() }}% funded</p>

          @if (campaign()!.endDate) {
            <p class="progress-card__dates">
              {{ closed() ? 'Ended' : 'Runs until' }}
              <time [attr.datetime]="campaign()!.endDate">{{
                campaign()!.endDate | date: 'd MMMM y'
              }}</time>
            </p>
          }

          <app-alert tone="info">
            We record donations manually after verification — this page never accepts card details.
          </app-alert>

          @if (!closed() && bank()) {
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
          }

          <a class="progress-card__contact" routerLink="/contact">Contact our finance team →</a>
        </div>
      </app-detail-layout>
    }
  `,
  styles: [
    `
      .campaign-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22rem;
        gap: var(--s-12);
        align-items: start;
      }
      .progress-card {
        display: grid;
        gap: var(--space-2);
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        box-shadow: var(--shadow-sm);
      }
      .progress-card__eyebrow {
        margin: 0;
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--text-link);
      }
      .progress-card__raised {
        margin: 0;
        font-family: var(--font-display);
        font-size: var(--fs-h2);
        font-weight: 600;
        color: var(--text-strong);
        font-variant-numeric: tabular-nums;
      }
      .progress-card__goal {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-faint);
      }
      .progress-card__meter {
        height: 8px;
        margin-top: var(--space-3);
        border-radius: var(--radius-pill);
        background: var(--surface-muted);
        overflow: hidden;
      }
      .progress-card__fill {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: var(--brand-primary);
        transition: width var(--transition-slow);
      }
      .progress-card__percent {
        margin: 0;
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--text-body);
      }
      .progress-card__dates {
        margin: var(--space-2) 0 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
      .progress-card app-alert {
        margin-top: var(--space-3);
      }
      .bank {
        margin: var(--space-3) 0 0;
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
      .progress-card__contact {
        font-size: var(--text-sm);
        font-weight: 600;
        text-decoration: none;
        margin-top: var(--space-2);
      }
      .give {
        margin-top: var(--space-8);
        padding-top: var(--space-6);
        border-top: 1px solid var(--border-subtle);
      }
      .give__title {
        margin: 0 0 var(--space-4);
        font-size: var(--fs-h2);
      }
    `,
  ],
})
export class CampaignDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly campaign = signal<Campaign | null>(null);
  protected readonly settings = this.settingsService.settings;

  protected readonly photo = computed(() => fallbackPhoto(this.slug()));
  protected readonly closed = computed(() => {
    const item = this.campaign();
    return (
      !!item &&
      (/^(closed|completed|cancelled|ended|archived)$/i.test(item.status) ||
        (!!item.endDate &&
          new Date(item.endDate + (item.endDate.length === 10 ? 'T23:59:59+05:00' : '')).getTime() <
            Date.now()))
    );
  });
  protected readonly percent = computed(() => {
    const campaign = this.campaign();
    if (!campaign) {
      return 0;
    }
    return Math.max(0, Math.min(100, Math.round(campaign.progressPercent ?? 0)));
  });

  /** Only renders when the administrator has published all three bank fields. */
  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Campaigns', link: '/campaigns' },
    { label: this.campaign()?.title ?? 'Campaign' },
  ]);

  protected readonly actions = computed(() => {
    if (this.closed()) return [{ label: 'Explore campaigns', link: '/campaigns' }];
    const bank = this.bank();
    return bank
      ? [{ label: 'How to give', link: '/donation-information' }]
      : [{ label: 'Contact us to give', link: '/contact' }];
  });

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
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.loading.set(true);
      this.missing.set(false);
      this.content
        .campaign(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((campaign) => {
          this.loading.set(false);
          if (!campaign) {
            this.missing.set(true);
            this.seo.apply({ title: "Content not found", noIndex: true });
            return;
          }
          this.campaign.set(campaign);
          this.seo.apply({
            title: campaign.seoTitle || campaign.title,
            description: campaign.seoDescription ?? campaign.shortDescription ?? '',
            image: campaign.coverImageUrl,
            path: `/campaigns/${campaign.slug}`,
            type: 'article',
          });
        });
    });
  }
}
