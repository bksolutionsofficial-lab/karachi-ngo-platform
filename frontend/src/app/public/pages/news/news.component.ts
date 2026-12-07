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
      eyebrow="News"
      title="From our schools and communities"
      subtitle="Programme updates, milestones and the occasional hard lesson — written by the people doing the work."
    />

    <div class="container section">
      @if (categories().length) {
        <div class="filter-bar" role="group" aria-label="Filter news by category">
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
        <div class="grid-3">
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
        </div>
      } @else if (articles().length === 0) {
        <app-empty-state
          icon="📰"
          title="No articles yet"
          message="Our team publishes updates after school visits and training sessions. Check back soon."
        />
      } @else {
        @if (lead() && page() === 0) {
          <div class="lead">
            <app-content-card [data]="lead()!" layout="horizontal" />
          </div>
        }

        <div class="grid-3">
          @for (card of pagedCards(); track card.link) {
            <app-content-card [data]="card" />
          }
        </div>

        <app-pagination
          [page]="page()"
          [size]="pageSize"
          [totalElements]="restCards().length"
          [totalPages]="totalPages()"
          (pageChange)="page.set($event)"
        />
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Stay connected"
        title="Prefer updates straight to your inbox?"
        body="Join our volunteer network to hear when we publish new fieldwork updates and open roles."
        primaryLabel="Join our volunteer network"
        primaryLink="/volunteer"
        secondaryLabel="Contact us"
        secondaryLink="/contact"
      />
    </div>
  `,
  styles: [
    `
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
        margin-bottom: var(--space-6);
      }
      .chip {
        padding: 0.4rem 0.9rem;
        border: 1px solid var(--line-200);
        border-radius: var(--radius-pill);
        background: var(--surface);
        font-size: var(--text-sm);
        font-weight: 500;
        color: var(--ink-600);
        cursor: pointer;
        transition: all var(--transition);
      }
      .chip:hover {
        border-color: var(--brand-primary);
        color: var(--brand-primary);
      }
      .chip--active {
        background: var(--brand-primary);
        border-color: var(--brand-primary);
        color: #fff;
      }
      .lead {
        margin-bottom: clamp(1.5rem, 4vw, 2.5rem);
      }
      .grid-3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(1rem, 2.5vw, 1.75rem);
      }
      @media (max-width: 980px) {
        .grid-3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .grid-3 {
          grid-template-columns: 1fr;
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
    imageUrl: article.coverImageUrl,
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
