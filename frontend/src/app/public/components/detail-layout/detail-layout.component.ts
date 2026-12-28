import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  BreadcrumbComponent,
  Crumb,
} from '../../../shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

export interface AsideAction {
  label: string;
  link: string;
  variant?: 'primary' | 'ghost' | 'secondary' | 'accent' | 'ghost-light';
}

/**
 * The shared arrangement for a detail page: a reading column and a narrow rail.
 *
 * Six pages — programme, project, campaign, article, event, album — had each written the same
 * `.layout { grid-template-columns: minmax(0, 1fr) 20rem }` and the same aside card, and they had
 * drifted: one rail collapsed at 900px, another at 940, one used `top: 6.5rem`, another `top: 7rem`.
 * This component is that arrangement written once.
 *
 * The rail is a `<slot>` in three parts, because every one of those pages wants the same three
 * things in the same order:
 *
 *   1. a call to action (donate, volunteer, register),
 *   2. a short list of facts — date, venue, status,
 *   3. links back into the section.
 *
 * Content that does not fit those three goes in the default slot under them.
 */
@Component({
  selector: 'app-detail-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BreadcrumbComponent, ButtonComponent],
  template: `
    <div
      class="page-container section split detail-layout"
      [class.detail-layout--editorial]="editorial()"
    >
      <article class="detail__main">
        @if (crumbs().length) {
          <app-breadcrumb [items]="crumbs()" />
        }
        <ng-content />
      </article>

      <aside
        class="split__rail split__rail--sticky detail__rail"
        [class.detail__rail--paired]="!!ctaTitle() && !!facts().length"
        [attr.aria-label]="railLabel()"
      >
        <ng-content select="[aside]" />
        @if (ctaTitle()) {
          <div class="rail-card rail-card--cta section--inverse">
            <div class="rail-card__copy">
              <h2 class="rail-card__title">{{ ctaTitle() }}</h2>
              @if (ctaBody()) {
                <p class="rail-card__body">{{ ctaBody() }}</p>
              }
            </div>
            <div class="rail-card__actions">
              @for (action of actions(); track action.link) {
                <app-button
                  [link]="action.link"
                  [variant]="
                    action.variant === 'ghost' || action.variant === 'ghost-light'
                      ? 'ghost-light'
                      : 'accent'
                  "
                  block
                  size="sm"
                >
                  {{ action.label }}
                </app-button>
              }
            </div>
          </div>
        }

        @if (facts().length) {
          <div class="rail-card">
            <h2 class="rail-card__title">{{ factsTitle() }}</h2>
            <dl class="rail-facts">
              @for (fact of facts(); track fact.label) {
                <div class="rail-facts__row">
                  <dt>{{ fact.label }}</dt>
                  <dd>{{ fact.value }}</dd>
                </div>
              }
            </dl>
          </div>
        }

        @if (backLink() || backLinks().length) {
          <nav class="rail-links" [attr.aria-label]="backLabel()">
            @if (backLink()) {
              <a [routerLink]="backLink()">← {{ backLabel() }}</a>
            }
            @for (link of backLinks(); track link.link) {
              <a [routerLink]="link.link">{{ link.label }}</a>
            }
          </nav>
        }
      </aside>
    </div>
  `,
  styles: [
    `
      .detail-layout--editorial {
        grid-template-columns: minmax(0, 1fr);
        gap: var(--s-8);
      }

      .detail-layout--editorial .detail__rail {
        position: static;
        grid-template-columns: minmax(0, 1fr);
        align-items: stretch;
        gap: var(--s-6);
        border-top: 1px solid var(--border-subtle);
        padding-top: var(--s-8);
      }

      .detail-layout--editorial .rail-links {
        grid-column: 1 / -1;
        display: flex;
        flex-wrap: wrap;
        gap: var(--s-6);
      }

      .rail-card__copy {
        display: grid;
        gap: var(--space-3);
        min-width: 0;
      }

      @media (min-width: 900px) {
        .detail-layout--editorial .detail__rail--paired {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .detail-layout--editorial .detail__rail:not(.detail__rail--paired) .rail-card--cta {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          align-items: center;
          gap: var(--s-6);
        }
      }

      .rail-card__actions {
        display: grid;
        gap: var(--s-3);
      }

      .detail-layout--editorial .rail-card__actions {
        grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
      }

      .detail__main {
        min-width: 0;
      }

      .detail__rail {
        display: grid;
        align-content: start;
        gap: var(--space-4);
        min-width: 0;
      }

      .rail-card {
        display: grid;
        gap: var(--space-3);
        padding: var(--space-5);
        background: var(--surface-raised);
        border: var(--card-border);
        border-radius: var(--radius-card);
        box-shadow: var(--card-shadow);
      }

      /* The call to action is the one card in the rail that should stand out, so
         it takes the accent surface. Text inside flips to the inverse palette. */
      .rail-card--cta {
        background: var(--surface-inverse);
        border-color: var(--surface-inverse);
      }

      .rail-card--cta .rail-card__title {
        color: var(--text-inverse);
      }

      .rail-card--cta .rail-card__body {
        color: var(--text-inverse-muted);
      }

      .rail-card__title {
        margin: 0;
        font-family: var(--font-display);
        font-size: var(--text-lg);
        font-weight: 600;
        line-height: var(--leading-snug);
        color: var(--text-strong);
        text-wrap: balance;
      }

      .rail-card__body {
        margin: 0;
        font-size: var(--text-sm);
        line-height: var(--leading-normal);
        color: var(--text-muted);
      }

      .rail-facts {
        display: grid;
        gap: var(--space-3);
        margin: 0;
      }

      .rail-facts__row {
        display: grid;
        gap: var(--s-1);
      }

      .rail-facts dt {
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--text-faint);
      }

      .rail-facts dd {
        margin: 0;
        font-size: var(--text-sm);
        line-height: 1.5;
        color: var(--text-heading);
        overflow-wrap: anywhere;
      }

      .rail-links {
        display: grid;
        gap: var(--space-2);
        font-size: var(--text-sm);
      }

      .rail-links a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        color: var(--text-link);
        text-decoration: none;
        transition: color var(--transition);
      }

      .rail-links a:hover {
        color: var(--text-link-hover);
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      .rail-links a:focus-visible {
        outline: none;
        border-radius: var(--radius-sm);
        box-shadow: var(--focus-ring);
      }
    `,
  ],
})
export class DetailLayoutComponent {
  readonly crumbs = input<Crumb[]>([]);
  readonly editorial = input(false);
  readonly railLabel = input('Further information');

  readonly ctaTitle = input('');
  readonly ctaBody = input('');
  readonly actions = input<AsideAction[]>([]);

  readonly factsTitle = input('Details');
  readonly facts = input<{ label: string; value: string }[]>([]);

  readonly backLink = input<string | null>(null);
  readonly backLabel = input('Back to listing');
  readonly backLinks = input<{ label: string; link: string }[]>([]);
}
