import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import {
  BreadcrumbComponent,
  Crumb,
} from '../../../shared/components/breadcrumb/breadcrumb.component';

/** Inner-page hero; editorial pages opt into a compact split photograph layout. */
@Component({
  selector: 'app-page-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BreadcrumbComponent],
  template: `
    @if (crumbs().length) {
      <div class="page-container page-hero__trail">
        <app-breadcrumb [items]="crumbs()" />
      </div>
    }
    @if (editorial()) {
      <section class="page-hero-editorial section--inverse">
        <div
          class="page-container page-hero-editorial__grid"
          [class.page-hero-editorial__grid--text]="!resolvedImage()"
        >
          <div class="page-hero-editorial__copy">
            @if (eyebrow()) {
              <p class="eyebrow">{{ eyebrow() }}</p>
            }
            <h1 class="page-hero-editorial__title">{{ title() }}</h1>
            @if (subtitle()) {
              <p class="page-hero-editorial__subtitle">{{ subtitle() }}</p>
            }
            <div class="page-hero__actions"><ng-content select="[editorial-actions]" /></div>
          </div>
          @if (resolvedImage(); as image) {
            <figure class="page-hero-editorial__figure">
              <img
                [src]="image"
                [alt]="illustrative() ? fallbackImageAlt() : imageAlt()"
                width="800"
                height="600"
                loading="eager"
                fetchpriority="high"
                decoding="async"
                (error)="onImageError(image)"
              />
              @if (illustrative()) {
                <figcaption>Illustrative photograph</figcaption>
              }
            </figure>
          }
        </div>
      </section>
    } @else {
      <section
        class="page-hero"
        [class.page-hero--image]="!!originalImage()"
        [class.page-hero--listing]="listing()"
      >
        @if (originalImage(); as image) {
          <img
            class="page-hero__image"
            [src]="image"
            [alt]="imageAlt()"
            width="1600"
            height="900"
            loading="eager"
            fetchpriority="high"
            decoding="async"
            (error)="onImageError(image)"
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
    }
  `,
  styleUrl: './page-hero.component.scss',
})
export class PageHeroComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input('');
  readonly subtitle = input('');
  readonly imageUrl = input<string | null>(null);
  readonly imageAlt = input('');
  readonly editorial = input(false);
  readonly listing = input(false);
  readonly crumbs = input<Crumb[]>([]);
  readonly fallbackImageUrl = input<string | null>(null);
  readonly fallbackImageAlt = input('');

  private readonly failedImages = signal<ReadonlySet<string>>(new Set());
  protected readonly originalImage = computed(() => {
    const url = this.imageUrl();
    return url && !this.failedImages().has(url) ? url : null;
  });
  protected readonly resolvedImage = computed(() => {
    const original = this.imageUrl();
    const fallback = this.fallbackImageUrl();
    const failed = this.failedImages();
    if (original && !failed.has(original)) return original;
    return fallback && !failed.has(fallback) ? fallback : null;
  });
  protected readonly illustrative = computed(
    () =>
      !!this.resolvedImage() &&
      this.resolvedImage() === this.fallbackImageUrl() &&
      this.resolvedImage() !== this.imageUrl(),
  );

  protected onImageError(url: string): void {
    this.failedImages.update((images) => new Set([...images, url]));
  }
}
