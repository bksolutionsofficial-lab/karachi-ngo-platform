import { DatePipe, DecimalPipe } from '@angular/common';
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
import { SeoService } from '../../../core/services/seo.service';
import { Project } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

/**
 * Single project. Financial fields are shown only when the API supplies them — there is no
 * placeholder amount, so a project without a recorded budget simply omits that row.
 */
@Component({
  selector: 'app-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    PageHeroComponent,
    RichTextComponent,
    CtaBandComponent,
    DetailLayoutComponent,
    SkeletonComponent,
    NotFoundComponent,
    BadgeComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section">
        <app-skeleton height="2.6rem" width="min(24rem, 100%)" />
      </div>
    } @else if (missing()) {
      <app-not-found />
    } @else {
      <app-page-hero
        [eyebrow]="project()!.categoryName ?? 'Project'"
        [title]="project()!.title"
        [subtitle]="project()!.shortDescription ?? ''"
        [imageUrl]="project()!.coverImageUrl"
        [imageAlt]="project()!.title"
      />
      <app-detail-layout
        [crumbs]="crumbs()"
        ctaTitle="Support this project"
        ctaBody="Contributions are recorded against this project's costs and appear in our annual report."
        [actions]="actions()"
        factsTitle="Project facts"
        [facts]="facts()"
        backLink="/projects"
        backLabel="All projects"
      >
        <app-rich-text [content]="project()!.descriptionHtml" />
      </app-detail-layout>

      <div class="container">
        <app-cta-band />
      </div>
    }
  `,
  styles: [
    `
      .layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 19rem;
        gap: clamp(2rem, 5vw, 4rem);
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
        font-size: 1rem;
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
  protected readonly project = signal<Project | null>(null);

  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Projects', link: '/projects' },
    { label: this.project()?.title ?? 'Project' },
  ]);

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
    if (project.budgetAmount !== null) {
      rows.push({ label: 'Budget', value: `PKR ${project.budgetAmount.toLocaleString('en-US')}` });
    }
    if (project.spentAmount !== null) {
      rows.push({ label: 'Spent', value: `PKR ${project.spentAmount.toLocaleString('en-US')}` });
    }
    if (project.beneficiaryCount !== null) {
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
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.content
        .project(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((project) => {
          this.loading.set(false);
          if (!project) {
            this.missing.set(true);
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
        });
    });
  }
}
