import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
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
      <div class="container section layout">
        <article class="layout__main">
          <app-rich-text [content]="project()!.descriptionHtml" />
        </article>

        <aside class="layout__aside">
          <div class="facts">
            <h2 class="facts__title">Project facts</h2>
            <dl class="facts__list">
              <div class="facts__row">
                <dt>Status</dt>
                <dd><app-badge [status]="project()!.status" /></dd>
              </div>
              @if (project()!.location) {
                <div class="facts__row">
                  <dt>Location</dt>
                  <dd>{{ project()!.location }}</dd>
                </div>
              }
              @if (project()!.startDate) {
                <div class="facts__row">
                  <dt>Started</dt>
                  <dd>{{ project()!.startDate | date: 'MMM y' }}</dd>
                </div>
              }
              @if (project()!.endDate) {
                <div class="facts__row">
                  <dt>Ends</dt>
                  <dd>{{ project()!.endDate | date: 'MMM y' }}</dd>
                </div>
              }
              @if (project()!.budgetAmount !== null) {
                <div class="facts__row">
                  <dt>Budget</dt>
                  <dd>PKR {{ project()!.budgetAmount | number: '1.0-0' }}</dd>
                </div>
              }
              @if (project()!.spentAmount !== null) {
                <div class="facts__row">
                  <dt>Spent</dt>
                  <dd>PKR {{ project()!.spentAmount | number: '1.0-0' }}</dd>
                </div>
              }
              @if (project()!.beneficiaryCount !== null) {
                <div class="facts__row">
                  <dt>Reached</dt>
                  <dd>{{ project()!.beneficiaryCount | number }} people</dd>
                </div>
              }
            </dl>
          </div>
          <a class="back-link" routerLink="/projects">← All projects</a>
        </aside>
      </div>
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
        background: var(--surface);
        border: 1px solid var(--line-200);
        border-radius: var(--radius-lg);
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
        border-bottom: 1px solid var(--line-100);
        font-size: var(--text-sm);
      }
      .facts__row:last-child {
        border-bottom: 0;
      }
      .facts__row dt {
        color: var(--ink-500);
      }
      .facts__row dd {
        margin: 0;
        font-weight: 550;
        color: var(--ink-800);
        text-align: right;
      }
      .back-link {
        font-size: var(--text-sm);
        color: var(--ink-500);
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
