import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/**
 * 404. Served for unknown routes and for CMS slugs that are unpublished or do not exist.
 *
 * A dead end is a design problem, not just a routing one: the page carries the same warm wash and
 * display type as the hero so a visitor who arrives from a stale link still recognises where they
 * are, and it offers real destinations rather than apologising.
 */
@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent, IconComponent],
  template: `
    <section class="not-found" aria-labelledby="not-found-title">
      <span class="not-found__wash" aria-hidden="true"></span>

      <div class="page-container not-found__inner">
        <p class="eyebrow">Error 404</p>

        <p class="not-found__code" aria-hidden="true">404</p>

        <h1 class="not-found__title" id="not-found-title">We could not find that page</h1>

        <p class="not-found__body">
          The link may be out of date, or the page may have been unpublished. Nothing is broken on
          your side — try one of these instead.
        </p>

        <div class="not-found__actions">
          <app-button link="/" size="lg">Back to the homepage</app-button>
          <app-button link="/contact" size="lg" variant="ghost"
            >Tell us what you were looking for</app-button
          >
        </div>

        <nav class="not-found__nav" aria-label="Popular pages">
          <p class="not-found__nav-label">Popular pages</p>
          <ul class="not-found__links">
            <li>
              <a routerLink="/programs">
                <span class="not-found__link-icon"><app-icon name="book" [size]="18" /></span>
                Programmes
              </a>
            </li>
            <li>
              <a routerLink="/campaigns">
                <span class="not-found__link-icon"><app-icon name="wallet" [size]="18" /></span>
                Campaigns
              </a>
            </li>
            <li>
              <a routerLink="/news">
                <span class="not-found__link-icon"><app-icon name="news" [size]="18" /></span>
                News
              </a>
            </li>
            <li>
              <a routerLink="/volunteer">
                <span class="not-found__link-icon"><app-icon name="users" [size]="18" /></span>
                Volunteer
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </section>
  `,
  styles: [
    `
      .not-found {
        position: relative;
        isolation: isolate;
        display: grid;
        place-items: center;
        min-height: min(78vh, 46rem);
        padding-block: clamp(3rem, 9vw, 6rem);
        overflow: clip;
      }

      /* The same soft shape the home hero and inner-page heroes use. */
      .not-found__wash {
        position: absolute;
        inset-block-start: -20%;
        inset-inline-end: -12%;
        width: min(34rem, 70vw);
        height: min(34rem, 70vw);
        z-index: -1;
        border-radius: 48% 52% 44% 56% / 54% 46% 54% 46%;
        background: var(--surface-highlight-soft);
        opacity: 0.7;
      }

      .not-found__inner {
        display: grid;
        justify-items: center;
        gap: var(--space-3);
        text-align: center;
      }

      /* The numeral is a watermark, not information: the heading says what
         happened, this says which error. */
      .not-found__code {
        margin: var(--space-2) 0 calc(-1 * var(--space-4));
        font-family: var(--font-display);
        font-size: clamp(5rem, 18vw, 9rem);
        font-weight: 600;
        line-height: 0.9;
        letter-spacing: -0.04em;
        color: var(--brand-primary);
        opacity: 0.1;
      }

      .not-found__title {
        margin: 0;
        font-family: var(--font-display);
        font-size: clamp(1.6rem, 3.8vw, 2.4rem);
        font-weight: 600;
        line-height: var(--leading-tight);
        letter-spacing: -0.02em;
        color: var(--text-strong);
        text-wrap: balance;
      }

      .not-found__body {
        margin: 0;
        max-width: 48ch;
        font-size: var(--text-md);
        line-height: var(--leading-normal);
        color: var(--text-muted);
        text-wrap: pretty;
      }

      .not-found__actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: var(--space-3);
        margin-top: var(--space-5);
      }

      .not-found__nav {
        margin-top: clamp(2rem, 5vw, 3.5rem);
        padding-top: var(--space-5);
        border-top: 1px solid var(--border-subtle);
        width: min(38rem, 100%);
      }

      .not-found__nav-label {
        margin: 0 0 var(--space-3);
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--text-faint);
      }

      .not-found__links {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: var(--space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .not-found__links a {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        padding: 0.5rem 1rem;
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-pill);
        background: var(--surface-raised);
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-heading);
        text-decoration: none;
        transition:
          border-color var(--transition),
          color var(--transition);
      }

      .not-found__links a:hover {
        border-color: var(--border-strong);
        color: var(--text-link);
      }

      .not-found__links a:focus-visible {
        outline: none;
        box-shadow: var(--focus-ring);
      }

      .not-found__link-icon {
        color: var(--text-faint);
        transition: color var(--transition);
      }

      .not-found__links a:hover .not-found__link-icon {
        color: var(--text-link);
      }

      @media (max-width: 520px) {
        .not-found__actions {
          flex-direction: column;
          align-items: stretch;
          width: 100%;
        }
      }
    `,
  ],
})
export class NotFoundComponent {
  constructor() {
    inject(SeoService).apply({ title: 'Page not found', path: '/not-found', noIndex: true });
  }
}
