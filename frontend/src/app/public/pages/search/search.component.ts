import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import {
  Campaign,
  EventItem,
  NewsArticle,
  Program,
  Project,
} from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import {
  ContentCardComponent,
  ContentCardData,
} from '../../components/content-card/content-card.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

interface SearchResult extends ContentCardData {
  kind: string;
}

/**
 * Client-side search across the published public content this session has already loaded.
 *
 * <p>Honest scope note: this searches content the browser has fetched (programmes, projects, news,
 * events, campaigns) — there is no server-side full-text index in the backend yet. Results are
 * therefore complete for those collections but do not include CMS page bodies. Documented in
 * docs/KNOWN_ISSUES.md.
 */
@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeroComponent,
    ContentCardComponent,
    FormFieldComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  template: `
    <app-page-hero
      eyebrow="Search"
      title="Find something specific"
      subtitle="Search programmes, projects, campaigns, news and events."
    />

    <div class="container section">
      <form [formGroup]="form" (ngSubmit)="search()" class="search-form" role="search">
        <app-form-field label="Search terms" inputId="search-input">
          <input
            id="search-input"
            type="search"
            formControlName="q"
            placeholder="e.g. literacy, teacher training, scholarship"
            autocomplete="off"
          />
        </app-form-field>
        <app-button type="submit" size="lg">Search</app-button>
      </form>

      @if (loading()) {
        <div class="results-grid">
          <app-skeleton height="16rem" radius="var(--radius-card)" />
          <app-skeleton height="16rem" radius="var(--radius-card)" />
        </div>
      } @else if (searched()) {
        <p class="results-count" role="status" aria-live="polite">
          {{ results().length }} result{{ results().length === 1 ? '' : 's' }} for
          <strong>“{{ submittedTerm() }}”</strong>
        </p>

        @if (results().length === 0) {
          <app-empty-state
            icon="search"
            title="Nothing matched that search"
            message="Try a broader term, or browse our programmes and news directly."
          />
        } @else {
          <div class="results-grid">
            @for (result of results(); track result.link + result.title) {
              <app-content-card [data]="result" />
            }
          </div>
        }
      }
    </div>
  `,
  styles: [
    `
      .search-form {
        display: flex;
        align-items: flex-start;
        gap: var(--space-3);
        margin-bottom: var(--space-6);
      }
      .search-form app-form-field {
        flex: 1;
      }
      .search-form app-button {
        margin-top: 1.65rem;
      }
      .results-count {
        margin: 0 0 var(--space-5);
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .results-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(19rem, 100%), 1fr));
        gap: clamp(1rem, 2.5vw, 1.75rem);
      }
      @media (max-width: 980px) {
        .results-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 700px) {
        .results-grid {
          grid-template-columns: 1fr;
        }
        .search-form {
          flex-direction: column;
        }
        .search-form app-button {
          margin-top: 0;
          width: 100%;
        }
      }
    `,
  ],
})
export class SearchComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly submittedTerm = signal('');
  protected readonly results = signal<SearchResult[]>([]);

  protected readonly form = this.fb.nonNullable.group({ q: [''] });

  private corpus: SearchResult[] = [];

  constructor() {
    this.seo.apply({ title: 'Search', path: '/search', noIndex: true });

    const initial = this.route.snapshot.queryParamMap.get('q') ?? '';
    if (initial) {
      this.form.setValue({ q: initial });
      this.loadCorpus(initial);
    }
  }

  search(): void {
    const term = this.form.getRawValue().q.trim();
    if (!term) {
      return;
    }
    void this.router.navigate([], { queryParams: { q: term }, replaceUrl: true });
    this.loadCorpus(term);
  }

  private loadCorpus(term: string): void {
    this.loading.set(true);
    this.submittedTerm.set(term);
    forkJoin({
      programs: this.content.programs().pipe(catchError(() => of([] as Program[]))),
      projects: this.content.projects().pipe(catchError(() => of([] as Project[]))),
      campaigns: this.content.campaigns().pipe(catchError(() => of([] as Campaign[]))),
      news: this.content.news().pipe(catchError(() => of([] as NewsArticle[]))),
      events: this.content.events().pipe(catchError(() => of([] as EventItem[]))),
    }).subscribe(({ programs, projects, campaigns, news, events }) => {
      this.corpus = [
        ...programs.map((program) => ({
          kind: 'Programme',
          title: program.title,
          summary: program.shortDescription,
          imageUrl: program.coverImageUrl,
          link: `/programs/${program.slug}`,
          eyebrow: 'Programme',
        })),
        ...projects.map((project) => ({
          kind: 'Project',
          title: project.title,
          summary: project.shortDescription,
          imageUrl: project.coverImageUrl,
          link: `/projects/${project.slug}`,
          eyebrow: project.categoryName ?? 'Project',
        })),
        ...campaigns.map((campaign) => ({
          kind: 'Campaign',
          title: campaign.title,
          summary: campaign.shortDescription,
          imageUrl: campaign.coverImageUrl,
          link: `/campaigns/${campaign.slug}`,
          eyebrow: 'Campaign',
        })),
        ...news.map((article) => ({
          kind: 'News',
          title: article.title,
          summary: article.excerpt,
          imageUrl: article.coverImageUrl,
          link: `/news/${article.slug}`,
          eyebrow: article.categoryName ?? 'News',
          date: article.publishedAt,
        })),
        ...events.map((event) => ({
          kind: 'Event',
          title: event.title,
          summary: null,
          imageUrl: event.coverImageUrl,
          link: `/events/${event.slug}`,
          eyebrow: 'Event',
          date: event.startsAt,
        })),
      ];
      this.results.set(this.match(term));
      this.loading.set(false);
      this.searched.set(true);
    });
  }

  private match(term: string): SearchResult[] {
    const needle = term.toLowerCase();
    const terms = needle.split(/\s+/).filter(Boolean);
    return (
      this.corpus
        .map((item) => ({
          item,
          haystack:
            `${item.title} ${item.summary ?? ''} ${item.eyebrow ?? ''} ${item.kind}`.toLowerCase(),
        }))
        .filter(({ haystack }) => terms.every((token) => haystack.includes(token)))
        // Title matches rank above body matches.
        .sort((a, b) => {
          const aTitle = a.item.title.toLowerCase().includes(needle) ? 0 : 1;
          const bTitle = b.item.title.toLowerCase().includes(needle) ? 0 : 1;
          return aTitle - bTitle;
        })
        .map(({ item }) => item)
    );
  }
}
