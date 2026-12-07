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
      eyebrow="Campaigns"
      title="Fundraising with the lights on"
      subtitle="Each campaign states its goal and what the money pays for. Progress counts verified contributions only."
    />

    <div class="container section">
      <app-alert tone="info" title="How progress is calculated">
        A campaign's raised total includes only donations our finance team has verified. Pledges,
        unconfirmed transfers and anonymous notes are excluded until they are verified.
      </app-alert>

      @if (loading()) {
        <div class="grid-3" style="margin-top: 2rem">
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
          <app-skeleton height="21rem" radius="var(--radius-lg)" />
        </div>
      } @else if (campaigns().length === 0) {
        <app-empty-state
          icon="🌱"
          title="No campaigns are open right now"
          message="We open campaigns when a programme needs specific funding. In the meantime you can support our general work."
        />
      } @else {
        @if (active().length) {
          <h2 class="group-title">Open campaigns</h2>
          <div class="grid-3">
            @for (campaign of active(); track campaign.id) {
              <app-campaign-card [campaign]="campaign" />
            }
          </div>
        }
        @if (closed().length) {
          <h2 class="group-title group-title--muted">Closed campaigns</h2>
          <div class="grid-3">
            @for (campaign of closed(); track campaign.id) {
              <app-campaign-card [campaign]="campaign" />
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
      .grid-3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(1rem, 2.5vw, 1.75rem);
      }
      .group-title {
        margin: var(--space-7) 0 var(--space-4);
        font-size: 1.35rem;
      }
      .group-title--muted {
        color: var(--ink-500);
      }
      @media (max-width: 980px) {
        .grid-3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .grid-3 {
          grid-template-columns: 1fr;
        }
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
