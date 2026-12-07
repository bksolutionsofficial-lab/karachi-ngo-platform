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
}

/**
 * Generic editorial card used for news, programmes, projects and stories. One component keeps the
 * grid rhythm consistent; the data shape decides what renders.
 */
@Component({
  selector: 'app-content-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, BadgeComponent],
  template: `
    <article class="card" [class.card--horizontal]="layout() === 'horizontal'">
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
          <span class="card__placeholder"><span aria-hidden="true">📚</span></span>
        }
      </a>
      <div class="card__body">
        <div class="card__meta">
          @if (data().eyebrow) {
            <span class="card__eyebrow">{{ data().eyebrow }}</span>
          }
          @if (data().date) {
            <time class="card__date" [attr.datetime]="data().date">{{
              data().date | date: 'd MMM y'
            }}</time>
          }
          @if (data().status) {
            <app-badge [status]="data().status!" />
          }
        </div>
        <h3 class="card__title">
          <a [routerLink]="data().link">{{ data().title }}</a>
        </h3>
        @if (data().summary) {
          <p class="card__summary">{{ data().summary }}</p>
        }
        @if (data().tags?.length) {
          <ul class="card__tags" aria-label="Tags">
            @for (tag of data().tags; track tag) {
              <li>{{ tag }}</li>
            }
          </ul>
        }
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
