import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Standard inner-page hero: editorial title block over an optional image.
 * Keeps every inner page visually consistent without duplicating markup.
 */
@Component({
  selector: 'app-page-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero" [class.page-hero--image]="!!imageUrl()">
      @if (imageUrl()) {
        <img
          class="page-hero__image"
          [src]="imageUrl()!"
          [alt]="imageAlt()"
          width="1600"
          height="900"
          loading="eager"
          fetchpriority="high"
          decoding="async"
        />
        <div class="page-hero__wash" aria-hidden="true"></div>
      }
      <div class="container page-hero__inner">
        @if (eyebrow()) {
          <p class="eyebrow">{{ eyebrow() }}</p>
        }
        <h1 class="page-hero__title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-hero__subtitle">{{ subtitle() }}</p>
        }
        <div class="page-hero__actions"><ng-content /></div>
      </div>
    </section>
  `,
  styleUrl: './page-hero.component.scss',
})
export class PageHeroComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input('');
  readonly subtitle = input('');
  readonly imageUrl = input<string | null>(null);
  readonly imageAlt = input('');
}
