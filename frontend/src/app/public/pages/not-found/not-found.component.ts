import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../core/services/seo.service';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/** 404 page. Served for unknown routes and for unpublishable/unavailable CMS slugs. */
@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ButtonComponent],
  template: `
    <div class="container not-found">
      <p class="not-found__code" aria-hidden="true">404</p>
      <h1 class="not-found__title">We could not find that page</h1>
      <p class="not-found__body">
        The link may be out of date, or the page may have been unpublished. Here are a few places
        that definitely exist:
      </p>
      <ul class="not-found__links">
        <li><a routerLink="/">Home</a></li>
        <li><a routerLink="/programs">Programmes</a></li>
        <li><a routerLink="/news">News</a></li>
        <li><a routerLink="/contact">Contact</a></li>
      </ul>
      <app-button link="/" size="lg">Back to the homepage</app-button>
    </div>
  `,
  styles: [
    `
      .not-found {
        display: grid;
        justify-items: center;
        text-align: center;
        padding-block: clamp(4rem, 12vw, 8rem);
        gap: var(--space-3);
      }
      .not-found__code {
        margin: 0;
        font-family: var(--font-display);
        font-size: clamp(4rem, 12vw, 7rem);
        font-weight: 600;
        line-height: 1;
        color: var(--brand-primary);
        opacity: 0.18;
      }
      .not-found__title {
        margin: 0;
        font-size: clamp(1.5rem, 3.4vw, 2.1rem);
      }
      .not-found__body {
        margin: 0;
        max-width: 48ch;
        color: var(--text-muted);
        line-height: 1.65;
      }
      .not-found__links {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: var(--space-4);
        margin: var(--space-4) 0;
        padding: 0;
        list-style: none;
      }
      .not-found__links a {
        font-size: var(--text-sm);
        font-weight: 550;
        text-decoration: none;
      }
    `,
  ],
})
export class NotFoundComponent {
  constructor() {
    inject(SeoService).apply({ title: 'Page not found', path: '/not-found', noIndex: true });
  }
}
