import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SeoService } from '../../../core/services/seo.service';
import { NewsArticle } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { BreadcrumbComponent } from '../../../shared/components/breadcrumb/breadcrumb.component';
import { NotFoundComponent } from '../not-found/not-found.component';

/** News article with byline, tags and share links. */
@Component({
  selector: 'app-article-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    PageHeroComponent,
    RichTextComponent,
    CtaBandComponent,
    SkeletonComponent,
    BreadcrumbComponent,
    NotFoundComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section">
        <app-skeleton height="2.6rem" width="min(30rem, 100%)" />
      </div>
    } @else if (missing()) {
      <app-not-found />
    } @else {
      <app-page-hero
        [eyebrow]="article()!.categoryName ?? 'News'"
        [title]="article()!.title"
        [subtitle]="article()!.excerpt ?? ''"
        [imageUrl]="article()!.coverImageUrl"
        [imageAlt]="article()!.title"
      />

      <div class="container section">
        <article class="article">
          <app-breadcrumb [items]="crumbs()" />
          <header class="article__meta">
            @if (article()!.authorName) {
              <span>By {{ article()!.authorName }}</span>
            }
            @if (article()!.publishedAt) {
              <span aria-hidden="true">·</span>
              <time [attr.datetime]="article()!.publishedAt">
                {{ article()!.publishedAt | date: 'd MMMM y' }}
              </time>
            }
          </header>

          <app-rich-text [content]="article()!.contentHtml" />

          @if (tags().length) {
            <ul class="article__tags" aria-label="Article tags">
              @for (tag of tags(); track tag) {
                <li>
                  <a [routerLink]="['/news']" [queryParams]="{ tag }">{{ tag }}</a>
                </li>
              }
            </ul>
          }

          <nav class="article__nav" aria-label="Article navigation">
            <a routerLink="/news">← Back to all news</a>
            <button type="button" class="share" (click)="share()">Share this article</button>
          </nav>
          @if (shareNote()) {
            <p class="article__note" role="status">{{ shareNote() }}</p>
          }
        </article>
      </div>

      <div class="container">
        <app-cta-band
          eyebrow="Get involved"
          title="Stories like this start with a classroom."
          body="Support a programme or volunteer your time — both change what happens next."
        />
      </div>
    }
  `,
  styles: [
    `
      .article {
        max-width: 44rem;
        margin-inline: auto;
      }
      .article__meta {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
        margin-bottom: var(--space-5);
        padding-bottom: var(--space-3);
        border-bottom: 1px solid var(--border-subtle);
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .article__tags {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
        margin: var(--space-6) 0 0;
        padding: 0;
        list-style: none;
      }
      .article__tags a {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        border-radius: var(--radius-pill);
        background: var(--surface-muted);
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--text-body);
        text-decoration: none;
      }
      .article__tags a:hover {
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
      }
      .article__nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        margin-top: var(--space-7);
        padding-top: var(--space-4);
        border-top: 1px solid var(--border-subtle);
        font-size: var(--text-sm);
      }
      .article__nav a {
        color: var(--text-muted);
        text-decoration: none;
      }
      .article__nav a:hover {
        color: var(--brand-primary);
      }
      .share {
        border: 1px solid var(--border-subtle);
        background: var(--surface-raised);
        border-radius: var(--radius-pill);
        padding: 0.4rem 1rem;
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--brand-primary);
        cursor: pointer;
      }
      .share:hover {
        border-color: var(--brand-primary);
        background: var(--brand-primary-soft);
      }
      .article__note {
        font-size: var(--text-xs);
        color: var(--success);
        margin-top: var(--space-2);
      }
    `,
  ],
})
export class ArticleDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly article = signal<NewsArticle | null>(null);
  protected readonly shareNote = signal('');

  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'News', link: '/news' },
    { label: this.article()?.title ?? 'Article' },
  ]);

  protected readonly tags = () => {
    const raw = this.article()?.tags;
    return raw
      ? raw
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [];
  };

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.content
        .article(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((article) => {
          this.loading.set(false);
          if (!article) {
            this.missing.set(true);
            return;
          }
          this.article.set(article);
          this.seo.apply({
            title: article.seoTitle || article.title,
            description: article.seoDescription ?? article.excerpt ?? '',
            image: article.coverImageUrl,
            path: `/news/${article.slug}`,
            type: 'article',
            publishedAt: article.publishedAt,
            siteName: this.settingsService.siteName(),
          });
        });
    });
  }

  async share(): Promise<void> {
    const article = this.article();
    if (!article) {
      return;
    }
    const url = `${window.location.origin}/news/${article.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, url });
        this.shareNote.set('Shared.');
        return;
      } catch {
        // The user dismissed the share sheet — fall through to the clipboard copy.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      this.shareNote.set('Link copied to your clipboard.');
    } catch {
      this.shareNote.set(`Copy this link: ${url}`);
    }
  }
}
