import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { catchError, of, forkJoin } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Program, Project } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { EditorialBodyComponent } from '../../components/editorial-body/editorial-body.component';
import { fallbackPhoto, withPhoto } from '../../utils/photo-fallback';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { RouterLink } from '@angular/router';
import { ContentCardComponent, ContentCardData } from '../../components/content-card/content-card.component';
import { projectsForProgramme } from './related-projects';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

/** Single programme. */
@Component({
  selector: 'app-program-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    EditorialBodyComponent,
    SkeletonComponent,
    NotFoundComponent,
    DetailLayoutComponent,
    ContentCardComponent, RouterLink,
  ],
  template: `
    @if (loading()) {
      <div class="container section">
        <app-skeleton height="2.6rem" width="min(24rem, 100%)" />
        <div class="program-detail__loading-copy">
          <app-skeleton height="var(--s-4)" /><app-skeleton height="var(--s-4)" width="90%" />
        </div>
      </div>
    } @else if (missing()) {
      <app-not-found />
    } @else {
      <app-page-hero
        [eyebrow]="'Programme'"
        [title]="program()!.title"
        [subtitle]="program()!.shortDescription ?? ''"
        [imageUrl]="program()!.coverImageUrl"
        [imageAlt]="program()!.title"
        [editorial]="true"
        [crumbs]="crumbs()"
        [fallbackImageUrl]="photo().url"
        [fallbackImageAlt]="photo().alt"
      />
      <app-detail-layout
        [editorial]="true"
        ctaTitle="Support this programme"
        ctaBody="Contributions are recorded against programme costs and reported in our annual report."
        [actions]="actions()"
        backLink="/programs"
        backLabel="All programmes"
        [backLinks]="[{ label: 'Ask a question', link: '/contact' }]"
      >
        <h2 class="detail-overview">About this programme</h2>
        <app-editorial-body [content]="program()!.descriptionHtml" />
      </app-detail-layout>
      <section class="related-projects section" aria-labelledby="related-projects-heading">
        <div class="container">
          <div class="related-projects__heading">
            <div><h2 id="related-projects-heading">Projects under this programme</h2>
              @if (relatedCards().length) { <p>{{ relatedCards().length }} published {{ relatedCards().length === 1 ? 'project' : 'projects' }}</p> }
            </div>
            <a routerLink="/projects">View all projects →</a>
          </div>
          @if (projectError()) {
            <p role="status">Projects could not be loaded. Please try refreshing this page.</p>
          } @else if (relatedCards().length) {
            <div class="related-projects__grid">
              @for (card of relatedCards(); track card.link) { <app-content-card [data]="card" /> }
            </div>
          } @else {
            <div class="related-projects__empty"><h3>No projects published yet</h3><p>Related projects will appear here as they are published.</p></div>
          }
        </div>
      </section>
    }
  `,
  styles: [
    `
      .related-projects { background: var(--surface-muted); }
      .related-projects__heading { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
      .related-projects__heading h2 { margin: 0 0 .35rem; }
      .related-projects__heading p { margin: 0; }
      .related-projects__heading a { color: var(--brand-primary-strong); font-weight: 650; }
      .related-projects__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; }
      .related-projects__empty { padding: 1.5rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-card); background: var(--surface-raised); }
      .related-projects__empty p { margin: 0; }
      @media(max-width: 900px) { .related-projects__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media(max-width: 580px) { .related-projects__grid { grid-template-columns: minmax(0, 1fr); gap: 1rem; } }
      .detail-overview {
        margin: 0 0 var(--s-4);
      }
      .layout__main {
        min-width: 0;
      }
      .program-detail__loading-copy {
        display: grid;
        gap: var(--s-3);
        margin-top: var(--s-8);
      }
    `,
  ],
})
export class ProgramDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly program = signal<Program | null>(null);

  protected readonly projects = signal<Project[]>([]);
  protected readonly projectError = signal(false);
  protected readonly relatedCards = computed<ContentCardData[]>(() =>
    projectsForProgramme(this.projects(), this.program()?.id).map(project => ({
      title: project.title, summary: project.shortDescription, ...withPhoto(project, project.title),
      link: '/projects/' + project.slug, eyebrow: project.categoryName ?? 'Project',
      status: project.status, location: project.location, ctaLabel: 'View project',
    })));

  /** The trail back to the listing. The current page is the heading, not a crumb. */
  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Programmes', link: '/programs' },
    { label: this.program()?.title ?? 'Programme' },
  ]);

  protected readonly photo = computed(() => fallbackPhoto(this.program()?.slug ?? ''));

  protected readonly actions = computed(() => [
    { label: 'How to donate', link: '/donation-information' },
    { label: 'Volunteer with us', link: '/volunteer', variant: 'ghost' as const },
  ]);

  constructor() {
    effect((onCleanup) => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.loading.set(true);
      this.missing.set(false);
      this.projects.set([]);
      this.projectError.set(false);
      const subscription = forkJoin({
        program: this.content.program(slug).pipe(catchError(() => of(null))),
        projects: this.content.projects().pipe(catchError(() => { this.projectError.set(true); return of([] as Project[]); })),
      }).subscribe(({program, projects}) => {
          this.projects.set(projects);
          this.loading.set(false);
          if (!program) {
            this.missing.set(true);
            this.seo.apply({ title: "Content not found", noIndex: true });
            return;
          }
          this.program.set(program);
          this.seo.apply({
            title: program.seoTitle || program.title,
            description: program.seoDescription ?? program.shortDescription ?? '',
            image: program.coverImageUrl,
            path: `/programs/${program.slug}`,
            type: 'article',
          });
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
