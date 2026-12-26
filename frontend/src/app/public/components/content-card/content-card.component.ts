import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardPhotoComponent } from '../card-photo/card-photo.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

export interface ContentCardData {
  title: string;
  summary?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  fallbackImageUrl?: string | null;
  fallbackImageAlt?: string | null;
  illustrative?: boolean;
  location?: string | null;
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
  imports: [RouterLink, DatePipe, BadgeComponent, CardPhotoComponent],
  template: `
    <article
      class="card"
      [class.card--interactive]="true"
      [class.card--horizontal]="layout() === 'horizontal'"
    >
      @if (data().imageUrl || data().fallbackImageUrl) {
        <a class="card__media" [routerLink]="data().link" tabindex="-1" aria-hidden="true">
          <app-card-photo
            [url]="data().imageUrl ?? null"
            [alt]="data().imageAlt ?? ''"
            [fallback]="data().fallbackImageUrl ?? null"
            [fallbackAlt]="data().fallbackImageAlt ?? ''"
            [illustrative]="data().illustrative ?? false"
            [eager]="eager()"
          />
        </a>
      }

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

        @if (data().location) {
          <p class="card__location">{{ data().location }}</p>
        }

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

  readonly eager = input(false);
}
