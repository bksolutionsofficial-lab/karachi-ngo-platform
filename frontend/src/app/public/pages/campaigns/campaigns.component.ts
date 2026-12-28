import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Campaign } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { CampaignCardComponent } from '../../components/campaign-card/campaign-card.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';

/**
 * Campaigns index, split into active and closed.
 *
 * The transparency note is not decoration: every figure on this page comes from verified
 * donations only, which is a deliberate policy rather than an implementation detail.
 */
@Component({
  selector: 'app-campaigns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    CampaignCardComponent,
    CtaBandComponent,
    SkeletonComponent,
    EmptyStateComponent,
    AlertComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      title="Fundraising campaigns"
      subtitle="Support published campaigns. Fundraising progress counts verified contributions only."
    />

    <div class="container section listing-section">
      <app-alert class="campaigns__transparency" tone="info" title="How progress is calculated">
        A campaign's raised total includes only donations our finance team has verified. Pledges,
        unconfirmed transfers and anonymous notes are excluded until they are verified.
      </app-alert>

      @if (loading()) {
        <div class="listing-grid campaigns__loading">
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
        </div>
      } @else if (campaigns().length === 0) {
        <app-empty-state
          icon="compass"
          title="No campaigns are open right now"
          message="We open campaigns when a programme needs specific funding. In the meantime you can support our general work."
        />
      } @else {
        @if (active().length) {
          <h2 class="group-title">Open campaigns</h2>
          <div class="listing-grid campaign-list">
            @for (campaign of active(); track campaign.id; let i = $index) {
              <app-campaign-card [campaign]="campaign" [eager]="i < 3" />
            }
          </div>
        }
        @if (closed().length) {
          <h2 class="group-title group-title--muted">Closed campaigns</h2>
          <div class="listing-grid campaign-list">
            @for (campaign of closed(); track campaign.id; let i = $index) {
              <app-campaign-card [campaign]="campaign" [eager]="i < 3" />
            }
          </div>
        }
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Give"
        title="Prefer to give without a campaign?"
        body="General contributions let us direct funds where the need is greatest. Bank details are published on our donation information page."
        primaryLabel="Donation information"
        primaryLink="/donation-information"
        secondaryLabel="Talk to us"
        secondaryLink="/contact"
      />
    </div>
  `,
  styles: [
    `
      app-alert.campaigns__transparency {
        display: block;
        margin-block-end: var(--s-8);
      }

      .group-title {
        margin: 0 0 var(--s-4);
      }

      .group-title--muted {
        margin-block-start: var(--s-10);
      }

      @media (min-width: 600px) {
        .campaign-list:has(> :nth-child(2):last-child) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .campaign-list:has(> :only-child) {
        grid-template-columns: minmax(0, 38rem);
      }

      .campaigns__loading {
        margin-top: var(--s-8);
      }
    `,
  ],
})
export class CampaignsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly campaigns = signal<Campaign[]>([]);

  protected readonly active = computed(() =>
    this.campaigns().filter((campaign) => campaign.status !== 'COMPLETED'),
  );
  protected readonly closed = computed(() =>
    this.campaigns().filter((campaign) => campaign.status === 'COMPLETED'),
  );

  constructor() {
    this.seo.apply({
      title: 'Campaigns',
      description:
        'Open and closed fundraising campaigns, with goals, verified progress and a clear statement of what donations fund.',
      path: '/campaigns',
    });
    this.content
      .campaigns()
      .pipe(catchError(() => of([] as Campaign[])))
      .subscribe((campaigns) => {
        this.campaigns.set(campaigns);
        this.loading.set(false);
      });
  }
}
