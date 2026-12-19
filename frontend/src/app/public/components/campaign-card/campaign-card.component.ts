import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Campaign } from '../../../core/models/content.models';
import { withPhoto } from '../../utils/photo-fallback';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/**
 * Campaign card with a progress meter.
 *
 * The percentage comes from the API, which computes it from verified donations only — this
 * component never derives a total from client-side data, so an unverified pledge can never appear
 * as money raised.
 */
@Component({
  selector: 'app-campaign-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DecimalPipe, ButtonComponent],
  template: `
    <article class="card campaign-card">
      <a
        class="card__media campaign-card__media"
        [routerLink]="['/campaigns', campaign().slug]"
        tabindex="-1"
        aria-hidden="true"
      >
        @if (photo().imageUrl) {
          <img
            [src]="photo().imageUrl"
            [alt]="photo().imageAlt"
            loading="lazy"
            decoding="async"
            width="640"
            height="400"
          />
        } @else {
          <span class="campaign-card__placeholder" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="28"
              height="28"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="4.5" />
              <circle cx="12" cy="12" r="1" />
            </svg>
          </span>
        }
        @if (campaign().status === 'COMPLETED') {
          <span class="campaign-card__flag">Goal reached</span>
        }
      </a>

      <div class="card__body campaign-card__body">
        <h3 class="card__title campaign-card__title">
          <a [routerLink]="['/campaigns', campaign().slug]">{{ campaign().title }}</a>
        </h3>
        @if (campaign().shortDescription) {
          <p class="campaign-card__summary">{{ campaign().shortDescription }}</p>
        }

        <div class="campaign-card__progress">
          <div
            class="meter"
            role="progressbar"
            [attr.aria-valuenow]="percent()"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-label]="'Fundraising progress for ' + campaign().title"
          >
            <span class="meter__fill" [style.width.%]="percent()"></span>
          </div>
          <div class="campaign-card__figures">
            @if (campaign().raisedAmount > 0) {
              <span class="campaign-card__raised">
                {{ campaign().currency }} {{ campaign().raisedAmount | number: '1.0-0' }}
              </span>
              <span class="campaign-card__goal">
                of {{ campaign().currency }} {{ campaign().goalAmount | number: '1.0-0' }} goal ·
                {{ percent() }}%
              </span>
            } @else {
              <span class="campaign-card__first-gift">Be the first to give</span>
            }
          </div>
        </div>

        <app-button
          class="campaign-card__cta"
          [link]="'/campaigns/' + campaign().slug"
          variant="primary"
          block
        >
          View campaign
        </app-button>
      </div>
    </article>
  `,
  styleUrl: './campaign-card.component.scss',
})
export class CampaignCardComponent {
  readonly campaign = input.required<Campaign>();

  /**
   * The campaign's own photograph, or one that ships with the site.
   *
   * The fallback lives here rather than on the campaigns index so every place a campaign card
   * appears gets it — the index, the homepage strip, and any future listing.
   */
  protected readonly photo = computed(() => withPhoto(this.campaign(), this.campaign().title));

  readonly percent = computed(() =>
    Math.max(0, Math.min(100, Math.round(this.campaign().progressPercent ?? 0))),
  );
}
