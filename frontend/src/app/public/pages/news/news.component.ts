import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { NewsArticle, NewsCategory } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import {
  ContentCardComponent,
  ContentCardData,
} from '../../components/content-card/content-card.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { withPhoto } from '../../utils/photo-fallback';

/** News index: featured lead article, category filter and a paginated grid (client-side page slice). */
@Component({
  selector: 'app-news',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    ContentCardComponent,
    CtaBandComponent,
    SkeletonComponent,
    EmptyStateComponent,
    PaginationComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      title="News and updates"
      subtitle="Read programme updates, community stories and the latest announcements from SDDO."
    />

    <div class="container section listing-section">
      @if (categories().length) {
        <div class="listing-filter" role="group" aria-label="Filter news by category">
          <button
            type="button"
            class="chip"
            [class.chip--active]="activeCategory() === null"
            [attr.aria-pressed]="activeCategory() === null"
            (click)="selectCategory(null)"
          >
            All
          </button>
          @for (category of categories(); track category.id) {
            <button
              type="button"
              class="chip"
              [class.chip--active]="activeCategory() === category.id"
              [attr.aria-pressed]="activeCategory() === category.id"
              (click)="selectCategory(category.id)"
            >
              {{ category.name }}
            </button>
          }
        </div>
      }

      @if (loading()) {
        <div class="listing-grid">
          <app-skeleton height="19rem" radius="var(--radius-card)" />
          <app-skeleton height="19rem" radius="var(--radius-card)" />
          <app-skeleton height="19rem" radius="var(--radius-card)" />
        </div>
      } @else if (articles().length === 0) {
        <app-empty-state
          icon="news"
          title="No articles yet"
          message="Our team publishes updates after school visits and training sessions. Check back soon."
        />
      } @else {
        @if (lead() && page() === 0) {
          <div class="featured-news">
            <app-content-card [data]="lead()!" layout="horizontal" [eager]="true" />
          </div>
        }

        @if (pagedCards().length) {
          <div
            class="listing-grid news-grid"
            [class.news-grid--paired]="pagedCards().length === 2 || pagedCards().length === 4"
          >
            @for (card of pagedCards(); track card.link; let i = $index) {
              <app-content-card
                [data]="card"
                [eager]="i < 3"
                [layout]="pagedCards().length === 1 ? 'horizontal' : 'vertical'"
              />
            }
          </div>
        }

        @if (totalPages() > 1) {
          <app-pagination
            [page]="page()"
            [size]="pageSize"
            [totalElements]="restCards().length"
            [totalPages]="totalPages()"
            (pageChange)="page.set($event)"
          />
        }
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Stay connected"
        title="Stay connected with SDDO"
        body="Explore volunteer opportunities and get in touch with our team."
        primaryLabel="Join our volunteer network"
        primaryLink="/volunteer"
        secondaryLabel="Contact us"
        secondaryLink="/contact"
      />
    </div>
  `,
  styles: [
    `
      .featured-news {
        margin-bottom: var(--s-6);
      }
      .featured-news:last-child {
        margin-bottom: 0;
      }
      .news-grid:has(> :only-child) {
        grid-template-columns: minmax(0, 1fr);
      }
      @media (min-width: 600px) {
        .news-grid--paired {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `,
  ],
})
export class NewsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly pageSize = 9;
  protected readonly loading = signal(true);
  protected readonly articles = signal<NewsArticle[]>([]);
  protected readonly categories = signal<NewsCategory[]>([]);
  protected readonly activeCategory = signal<number | null>(null);
  protected readonly page = signal(0);

  /** The newest featured article gets a wider treatment on page one. */
  protected readonly lead = computed<ContentCardData | null>(() => {
    const featured = this.articles().find((article) => article.featured);
    return featured ? toCard(featured) : null;
  });

  protected readonly restCards = computed(() => {
    const leadSlug = this.articles().find((article) => article.featured)?.slug;
    return this.articles()
      .filter((article) => article.slug !== leadSlug)
      .map(toCard);
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.restCards().length / this.pageSize)),
  );

  protected readonly pagedCards = computed(() => {
    const start = this.page() * this.pageSize;
    return this.restCards().slice(start, start + this.pageSize);
  });

  constructor() {
    this.seo.apply({
      title: 'News',
      description:
        'Latest news, fieldwork updates and announcements from our education programmes.',
      path: '/news',
    });
    this.content
      .newsCategories()
      .pipe(catchError(() => of([] as NewsCategory[])))
      .subscribe({
        next: (categories) => this.categories.set(categories),
      });
    this.fetch(null);
  }

  selectCategory(id: number | null): void {
    if (this.activeCategory() === id) {
      return;
    }
    this.activeCategory.set(id);
    this.page.set(0);
    this.fetch(id);
  }

  private fetch(categoryId: number | null): void {
    this.loading.set(true);
    this.content
      .news(categoryId ?? undefined)
      .pipe(catchError(() => of([] as NewsArticle[])))
      .subscribe((articles) => {
        this.articles.set(articles);
        this.loading.set(false);
      });
  }
}

function toCard(article: NewsArticle): ContentCardData {
  return {
    title: article.title,
    summary: article.excerpt,
    ...withPhoto(article, article.title),
    link: `/news/${article.slug}`,
    eyebrow: article.categoryName,
    date: article.publishedAt,
    tags: article.tags
      ? article.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : null,
  };
}
