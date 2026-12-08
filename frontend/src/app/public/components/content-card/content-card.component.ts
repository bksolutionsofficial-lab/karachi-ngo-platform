import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

export interface ContentCardData {
  title: string;
  summary?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  link: string;
  eyebrow?: string | null;
  date?: string | null;
  status?: string | null;
  tags?: string[] | null;
  /** Optional call to action; defaults to "Read more". */
  ctaLabel?: string | null;
}

/**
 * The editorial card used for news, programmes, projects and stories.
 *
 * One component keeps the grid rhythm consistent across the site: a listing page decides how
 * many columns to show, never what a card looks like. The shell is the global `.card` class, so
 * hover, border, radius and focus behave identically to the cards on the homepage.
 *
 * The whole card is not wrapped in one <a>: a headline link plus an image link inside a single
 * anchor would nest interactive elements. Instead the image link is `tabindex="-1"
 * aria-hidden`, and the title is the real destination — which is also what a screen reader
 * announces first.
 */
@Component({
  selector: 'app-content-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, BadgeComponent],
  template: `
    <article
      class="card"
      [class.card--interactive]="true"
      [class.card--horizontal]="layout() === 'horizontal'"
    >
      <a class="card__media" [routerLink]="data().link" tabindex="-1" aria-hidden="true">
        @if (data().imageUrl) {
          <img
            [src]="data().imageUrl!"
            [alt]="data().imageAlt || ''"
            loading="lazy"
            decoding="async"
            width="640"
            height="420"
          />
        } @else {
          <span class="card__placeholder" aria-hidden="true">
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
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
            </svg>
          </span>
        }
      </a>

      <div class="card__body">
        @if (data().eyebrow || data().date || data().status) {
          <p class="card__meta">
            @if (data().eyebrow) {
              <span class="card__eyebrow">{{ data().eyebrow }}</span>
            }
            @if (data().date) {
              <time [attr.datetime]="data().date">{{ data().date | date: 'd MMM y' }}</time>
            }
            @if (data().status) {
              <app-badge [status]="data().status!" />
            }
          </p>
        }

        <h3 class="card__title">
          <a [routerLink]="data().link">{{ data().title }}</a>
        </h3>

        @if (data().summary) {
          <p class="card__text card__summary">{{ data().summary }}</p>
        }

        @if (data().tags?.length) {
          <ul class="card__tags" aria-label="Tags">
            @for (tag of data().tags; track tag) {
              <li>{{ tag }}</li>
            }
          </ul>
        }

        <div class="card__foot">
          <a class="text-link" [routerLink]="data().link">
            {{ data().ctaLabel || 'Read more' }}
            <span class="sr-only">about {{ data().title }}</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </article>
  `,
  styleUrl: './content-card.component.scss',
})
export class ContentCardComponent {
  readonly data = input.required<ContentCardData>();
  readonly layout = input<'vertical' | 'horizontal'>('vertical');

  protected readonly hasImage = computed(() => !!this.data().imageUrl);
}
