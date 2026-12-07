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
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';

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
    SkeletonComponent,
    NotFoundComponent,
    AlertComponent,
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
      />

      <div class="container section">
        <div class="campaign-layout">
          <article class="campaign-layout__main">
            <app-rich-text [content]="campaign()!.descriptionHtml" />

            @if (settings().donationInstructions) {
              <section class="give" aria-labelledby="give-title">
                <h2 class="give__title" id="give-title">How to contribute</h2>
                <app-rich-text [content]="settings().donationInstructions" />
              </section>
            }
          </article>

          <aside class="campaign-layout__aside" aria-label="Campaign progress">
            <div class="progress-card">
              <p class="progress-card__eyebrow">Verified so far</p>
              <p class="progress-card__raised">
                {{ campaign()!.currency }} {{ campaign()!.raisedAmount | number: '1.0-0' }}
              </p>
              <p class="progress-card__goal">
                of {{ campaign()!.currency }} {{ campaign()!.goalAmount | number: '1.0-0' }} goal
              </p>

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
                  Runs until
                  <time [attr.datetime]="campaign()!.endDate">{{
                    campaign()!.endDate | date: 'd MMMM y'
                  }}</time>
                </p>
              }

              <app-alert tone="info">
                We record donations manually after verification — this page never accepts card
                details.
              </app-alert>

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
              }

              <a class="progress-card__contact" routerLink="/contact">Contact our finance team →</a>
            </div>
          </aside>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .campaign-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22rem;
        gap: clamp(2rem, 5vw, 4rem);
        align-items: start;
      }
      .campaign-layout__aside {
        position: sticky;
        top: 6.5rem;
      }
      .progress-card {
        display: grid;
        gap: var(--space-2);
        padding: var(--space-5);
        background: var(--surface);
        border: 1px solid var(--line-200);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-sm);
      }
      .progress-card__eyebrow {
        margin: 0;
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--brand-secondary-strong);
      }
      .progress-card__raised {
        margin: 0;
        font-family: var(--font-display);
        font-size: clamp(1.6rem, 3vw, 2rem);
        font-weight: 600;
        color: var(--ink-900);
        font-variant-numeric: tabular-nums;
      }
      .progress-card__goal {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--ink-400);
      }
      .progress-card__meter {
        height: 0.6rem;
        margin-top: var(--space-3);
        border-radius: var(--radius-pill);
        background: var(--surface-sunken);
        overflow: hidden;
      }
      .progress-card__fill {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, var(--brand-primary), var(--brand-secondary));
        transition: width 700ms cubic-bezier(0.2, 0.7, 0.3, 1);
      }
      .progress-card__percent {
        margin: 0;
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--ink-600);
      }
      .progress-card__dates {
        margin: var(--space-2) 0 0;
        font-size: var(--text-xs);
        color: var(--ink-400);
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
        color: var(--ink-500);
      }
      .bank dd {
        margin: 0;
        font-weight: 550;
        text-align: right;
        color: var(--ink-800);
      }
      .bank__number {
        font-family: var(--font-mono);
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
        border-top: 1px solid var(--line-200);
      }
      .give__title {
        margin: 0 0 var(--space-4);
        font-size: 1.4rem;
      }
      @media (max-width: 940px) {
        .campaign-layout {
          grid-template-columns: 1fr;
        }
        .campaign-layout__aside {
          position: static;
        }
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

  protected readonly percent = computed(() => {
    const campaign = this.campaign();
    if (!campaign) {
      return 0;
    }
    return Math.max(0, Math.min(100, Math.round(campaign.progressPercent ?? 0)));
  });

  /** Only renders when the administrator has published all three bank fields. */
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
      this.content
        .campaign(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((campaign) => {
          this.loading.set(false);
          if (!campaign) {
            this.missing.set(true);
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
