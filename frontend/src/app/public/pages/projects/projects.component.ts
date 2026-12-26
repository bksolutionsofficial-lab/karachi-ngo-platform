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
import { filterProjects, groupProjectCategories } from './project-filters';
import { withPhoto } from '../../utils/photo-fallback';

/** Projects index with category groups; all public project records remain available. */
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
      [listing]="true"
      title="Our projects"
      subtitle="Explore published projects, locations and current progress across our communities."
    />

    <div class="container section listing-section">
      @if (filters().length) {
        <div class="listing-filter" role="group" aria-label="Filter projects by category">
          <button
            type="button"
            class="chip"
            [class.chip--active]="activeCategory() === null"
            [attr.aria-pressed]="activeCategory() === null"
            (click)="selectCategory(null)"
          >
            All
          </button>
          @for (category of filters(); track category.key) {
            <button
              type="button"
              class="chip"
              [class.chip--active]="activeCategory() === category.key"
              [attr.aria-pressed]="activeCategory() === category.key"
              (click)="selectCategory(category.key)"
            >
              {{ category.label }}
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
      } @else if (cards().length === 0) {
        <app-empty-state
          icon="compass"
          title="No projects in this category"
          message="Try another category, or browse our programmes to see the wider work."
        />
      } @else {
        <div class="listing-heading">
          <h2>Explore projects</h2>
          <p class="listing-count" role="status">{{ cards().length }} projects</p>
        </div>
        <div class="listing-grid">
          @for (card of cards(); track card.link; let i = $index) {
            <app-content-card [data]="card" [eager]="i < 3" />
          }
        </div>
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Get involved"
        title="Volunteer with SDDO"
        body="If you have time, skills or a network, there is a role for you."
        primaryLabel="Volunteer with us"
        primaryLink="/volunteer"
        secondaryLabel=""
      />
    </div>
  `,
  styles: [``],
})
export class ProjectsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly projects = signal<Project[]>([]);
  protected readonly categories = signal<ProjectCategory[]>([]);
  protected readonly activeCategory = signal<string | null>(null);
  protected readonly filters = computed(() => groupProjectCategories(this.categories()));

  protected readonly cards = computed<ContentCardData[]>(() =>
    filterProjects(
      this.projects(),
      this.filters().find((f) => f.key === this.activeCategory()),
    ).map((project) => ({
      title: project.title,
      summary: project.shortDescription,
      ...withPhoto(project, project.title),
      link: `/projects/${project.slug}`,
      eyebrow: project.categoryName ?? 'Project',
      status: project.status,
      location: project.location,
      ctaLabel: 'View project',
    })),
  );

  constructor() {
    this.seo.apply({
      title: 'Projects',
      description:
        'Explore published SDDO projects across Sindh, including their locations and status.',
      path: '/projects',
    });
    this.content
      .projectCategories()
      .pipe(catchError(() => of([] as ProjectCategory[])))
      .subscribe({
        next: (categories) => this.categories.set(categories),
      });
    this.fetch();
  }

  selectCategory(key: string | null): void {
    this.activeCategory.set(key);
  }

  private fetch(): void {
    this.loading.set(true);
    this.content
      .projects()
      .pipe(catchError(() => of([] as Project[])))
      .subscribe((projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      });
  }
}
