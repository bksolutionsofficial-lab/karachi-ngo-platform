import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Project, ProjectCategory } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import {
  ContentCardComponent,
  ContentCardData,
} from '../../components/content-card/content-card.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

/** Projects index with category filter (server-side filtering by category id). */
@Component({
  selector: 'app-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    ContentCardComponent,
    CtaBandComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-hero
      eyebrow="Projects"
      title="Initiatives on the ground"
      subtitle="Locations, timelines and status — published by the programme team as work progresses."
    />

    <div class="container section">
      @if (categories().length) {
        <div class="filter-bar" role="group" aria-label="Filter projects by category">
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
      } @else if (cards().length === 0) {
        <app-empty-state
          icon="🧭"
          title="No projects in this category"
          message="Try another category, or browse our programmes to see the wider work."
        />
      } @else {
        <div class="grid-3">
          @for (card of cards(); track card.link) {
            <app-content-card [data]="card" />
          }
        </div>
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Get involved"
        title="Projects move faster with volunteers."
        body="If you have time, skills or a network, there is a role for you."
        primaryLabel="Volunteer with us"
        primaryLink="/volunteer"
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
export class ProjectsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly projects = signal<Project[]>([]);
  protected readonly categories = signal<ProjectCategory[]>([]);
  protected readonly activeCategory = signal<number | null>(null);

  protected readonly cards = computed<ContentCardData[]>(() =>
    this.projects().map((project) => ({
      title: project.title,
      summary: project.shortDescription,
      imageUrl: project.coverImageUrl,
      link: `/projects/${project.slug}`,
      eyebrow: project.categoryName ?? 'Project',
      status: project.status === 'ACTIVE' ? null : project.status,
    })),
  );

  constructor() {
    this.seo.apply({
      title: 'Projects',
      description:
        'Active and completed education projects — where they are, what they cost and whether they are on track.',
      path: '/projects',
    });
    this.content
      .projectCategories()
      .pipe(catchError(() => of([] as ProjectCategory[])))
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
    this.fetch(id);
  }

  private fetch(categoryId: number | null): void {
    this.loading.set(true);
    this.content
      .projects(categoryId ?? undefined)
      .pipe(catchError(() => of([] as Project[])))
      .subscribe((projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      });
  }
}
