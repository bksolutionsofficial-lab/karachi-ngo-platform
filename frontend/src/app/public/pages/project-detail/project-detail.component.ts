import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { catchError, map, of, switchMap, timeout } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Project } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { EditorialBodyComponent } from '../../components/editorial-body/editorial-body.component';
import { fallbackPhoto } from '../../utils/photo-fallback';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

/**
 * Single project. Financial fields are shown only when the API supplies them — there is no
 * placeholder amount, so a project without a recorded budget simply omits that row.
 */
@Component({
  selector: 'app-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    EditorialBodyComponent,
    DetailLayoutComponent,
    SkeletonComponent,
    EmptyStateComponent,
    NotFoundComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section" role="status" aria-live="polite" aria-label="Loading project">
        <app-skeleton height="2.6rem" width="min(24rem, 100%)" />
        <p class="loading-message">Loading project details…</p>
      </div>
    } @else if (loadError()) {
      <div class="container section">
        <app-empty-state
          icon="compass"
          title="Project details couldn’t be loaded"
          message="Please check your connection and try again. The project page is still available."
        >
          <button type="button" class="retry-button" (click)="retry()">Try again</button>
        </app-empty-state>
      </div>
    } @else if (missing()) {
      <app-not-found />
    } @else if (project(); as currentProject) {
      <app-page-hero
        [eyebrow]="currentProject.categoryName ?? 'Project'"
        [title]="currentProject.title"
        [subtitle]="currentProject.shortDescription ?? ''"
        [imageUrl]="currentProject.coverImageUrl"
        [imageAlt]="currentProject.title"
        [editorial]="true"
        [crumbs]="crumbs()"
        [fallbackImageUrl]="photo().url"
        [fallbackImageAlt]="photo().alt"
      />
      <app-detail-layout
        [editorial]="true"
        ctaTitle="Support this project"
        ctaBody="Contributions are recorded against this project's costs and appear in our annual report."
        [actions]="actions()"
        factsTitle="Project facts"
        [facts]="facts()"
        backLink="/projects"
        backLabel="All projects"
      >
        <h2 class="detail-overview">About this project</h2>
        <app-editorial-body [content]="currentProject.descriptionHtml" />
      </app-detail-layout>
    }
  `,
  styles: [
    `
      .detail-overview {
        margin: 0 0 var(--s-4);
      }
      .loading-message {
        margin: var(--space-3) 0 0;
        color: var(--text-muted);
      }

      .retry-button {
        min-height: 44px;
        padding: var(--space-2) var(--space-4);
        border: 0;
        border-radius: var(--radius-pill);
        background: var(--brand-primary);
        color: var(--text-inverse);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }

      .retry-button:hover {
        background: var(--brand-primary-hover, var(--brand-primary));
      }

      .retry-button:focus-visible {
        outline: none;
        box-shadow: var(--focus-ring);
      }

      .layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 19rem;
        gap: var(--s-12);
        align-items: start;
      }
      .layout__aside {
        position: sticky;
        top: 6.5rem;
        display: grid;
        gap: var(--space-4);
      }
      .facts {
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .facts__title {
        margin: 0 0 var(--space-3);
        font-size: var(--fs-body);
      }
      .facts__list {
        margin: 0;
        display: grid;
      }
      .facts__row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--space-3);
        padding: var(--space-2) 0;
        border-bottom: 1px solid var(--border-hairline);
        font-size: var(--text-sm);
      }
      .facts__row:last-child {
        border-bottom: 0;
      }
      .facts__row dt {
        color: var(--text-muted);
      }
      .facts__row dd {
        margin: 0;
        font-weight: 550;
        color: var(--text-heading);
        text-align: right;
      }
      .back-link {
        font-size: var(--text-sm);
        color: var(--text-muted);
        text-decoration: none;
      }
      .back-link:hover {
        color: var(--brand-primary);
      }
      @media (max-width: 900px) {
        .layout {
          grid-template-columns: 1fr;
        }
        .layout__aside {
          position: static;
        }
      }
    `,
  ],
})
export class ProjectDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly loadError = signal(false);
  protected readonly project = signal<Project | null>(null);
  private readonly retryCount = signal(0);

  protected retry(): void {
    this.retryCount.update((count) => count + 1);
  }

  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Projects', link: '/projects' },
    { label: this.project()?.title ?? 'Project' },
  ]);

  protected readonly photo = computed(() => fallbackPhoto(this.project()?.slug ?? ''));

  protected readonly actions = computed(() => [
    { label: 'How to donate', link: '/donation-information' },
    { label: 'Volunteer with us', link: '/volunteer', variant: 'ghost' as const },
  ]);

  /**
   * The rail's fact list. Only fields the API actually returned appear — a blank
   * row saying "Budget: —" reads as a missing number rather than an absent one.
   */
  protected readonly facts = computed(() => {
    const project = this.project();
    if (!project) {
      return [];
    }
    const rows: { label: string; value: string }[] = [];
    rows.push({ label: 'Status', value: this.statusLabel(project.status) });
    if (project.location) rows.push({ label: 'Location', value: project.location });
    if (project.startDate) {
      rows.push({
        label: 'Started',
        value: new Date(project.startDate).toLocaleDateString('en-GB', {
          month: 'short',
          year: 'numeric',
        }),
      });
    }
    if (project.endDate) {
      rows.push({
        label: 'Ends',
        value: new Date(project.endDate).toLocaleDateString('en-GB', {
          month: 'short',
          year: 'numeric',
        }),
      });
    }
    if (typeof project.budgetAmount === 'number' && Number.isFinite(project.budgetAmount)) {
      rows.push({ label: 'Budget', value: `PKR ${project.budgetAmount.toLocaleString('en-US')}` });
    }
    if (typeof project.spentAmount === 'number' && Number.isFinite(project.spentAmount)) {
      rows.push({ label: 'Spent', value: `PKR ${project.spentAmount.toLocaleString('en-US')}` });
    }
    if (typeof project.beneficiaryCount === 'number' && Number.isFinite(project.beneficiaryCount)) {
      rows.push({
        label: 'Reached',
        value: `${project.beneficiaryCount.toLocaleString('en-US')} people`,
      });
    }
    return rows;
  });

  private statusLabel(status: string): string {
    return (
      { PLANNED: 'Planned', ACTIVE: 'Active', ON_HOLD: 'On hold', COMPLETED: 'Completed' }[
        status
      ] ?? status
    );
  }

  constructor() {
    effect((onCleanup) => {
      const slug = this.slug();
      this.retryCount();
      this.loading.set(true);
      this.missing.set(false);
      this.loadError.set(false);
      this.project.set(null);

      if (!slug) {
        this.loading.set(false);
        this.missing.set(true);
            this.seo.apply({ title: "Content not found", noIndex: true });
        return;
      }

      const findInPublishedProjects = () =>
        this.content
          .projects()
          .pipe(map((projects) => projects.find((item) => item.slug === slug) ?? null));

      const request = this.content
        .project(slug)
        .pipe(
          timeout({ first: 20_000 }),
          catchError(() => of(null)),
          switchMap((project) =>
            project?.slug === slug && project.title?.trim()
              ? of(project)
              : findInPublishedProjects(),
          ),
        )
        .subscribe({
          next: (project) => {
            this.loading.set(false);
            if (!project) {
              this.missing.set(true);
            this.seo.apply({ title: "Content not found", noIndex: true });
              return;
            }
            this.project.set(project);
            this.seo.apply({
              title: project.seoTitle || project.title,
              description: project.seoDescription ?? project.shortDescription ?? '',
              image: project.coverImageUrl,
              path: `/projects/${project.slug}`,
              type: 'article',
            });
          },
          error: () => {
            this.loading.set(false);
            this.loadError.set(true);
          },
        });

      onCleanup(() => request.unsubscribe());
    });
  }
}
