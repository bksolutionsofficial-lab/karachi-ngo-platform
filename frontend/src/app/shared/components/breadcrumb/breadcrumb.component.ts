import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Crumb {
  label: string;
  /** Omit on the final crumb: the current page is not a link. */
  link?: string | null;
}

/**
 * Breadcrumb trail for the pages that sit under a section — a programme, a project, an article,
 * an event. It answers "where am I" before the heading does, which matters most on a detail page
 * reached from a search engine rather than from the listing.
 *
 * The separator is drawn in CSS rather than typed into the markup, so a screen reader reads
 * "Home, Programmes, Foundational literacy" and not "Home slash Programmes slash".
 */
@Component({
  selector: 'app-breadcrumb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol class="crumbs__list">
        @for (crumb of items(); track crumb.label; let last = $last) {
          <li class="crumbs__item">
            @if (crumb.link && !last) {
              <a class="crumbs__link" [routerLink]="crumb.link">{{ crumb.label }}</a>
            } @else {
              <span class="crumbs__current" [attr.aria-current]="last ? 'page' : null">
                {{ crumb.label }}
              </span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: [
    `
      .crumbs {
        margin-bottom: var(--breadcrumb-margin-bottom, var(--space-4));
      }

      .crumbs__list {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--s-2);
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: var(--text-xs);
      }

      .crumbs__item {
        display: inline-flex;
        align-items: center;
        gap: var(--s-2);
        min-width: 0;
      }

      /* The chevron belongs between items, never before the first. */
      .crumbs__item + .crumbs__item::before {
        content: '';
        flex: none;
        width: 5px;
        height: 5px;
        border-inline-end: 1px solid var(--text-faint);
        border-block-start: 1px solid var(--text-faint);
        transform: rotate(45deg);
      }

      .crumbs__link {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        color: var(--text-muted);
        text-decoration: none;
        transition: color var(--transition);
      }

      .crumbs__link:hover {
        color: var(--text-link);
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      .crumbs__link:focus-visible {
        outline: none;
        border-radius: var(--radius-sm);
        box-shadow: var(--focus-ring);
      }

      /* The current page is not interactive, so it takes the stronger weight —
         it is the one crumb the reader is actually looking for. */
      .crumbs__current {
        overflow: hidden;
        font-weight: 600;
        color: var(--text-heading);
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 24ch;
      }
    `,
  ],
})
export class BreadcrumbComponent {
  readonly items = input.required<Crumb[]>();
}
