import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Program } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/** Single programme. */
@Component({
  selector: 'app-program-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageHeroComponent,
    RichTextComponent,
    CtaBandComponent,
    SkeletonComponent,
    NotFoundComponent,
    ButtonComponent,
  ],
  template: `
    @if (loading()) {
      <div class="container section">
        <app-skeleton height="2.6rem" width="min(24rem, 100%)" />
        <div style="margin-top: 2rem; display: grid; gap: .6rem">
          <app-skeleton height="1rem" /><app-skeleton height="1rem" width="90%" />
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
      />
      <div class="container section layout">
        <article class="layout__main">
          <app-rich-text [content]="program()!.descriptionHtml" />
        </article>
        <aside class="layout__aside" aria-label="Take action">
          <div class="aside-card">
            <h2 class="aside-card__title">Support this programme</h2>
            <p class="aside-card__body">
              Contributions are recorded against programme costs and reported in our annual report.
            </p>
            <app-button link="/donation-information" block>How to donate</app-button>
            <app-button link="/volunteer" variant="ghost" block>Volunteer with us</app-button>
          </div>
          <div class="aside-links">
            <a routerLink="/programs">← All programmes</a>
            <a routerLink="/contact">Ask a question</a>
          </div>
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
        grid-template-columns: minmax(0, 1fr) 20rem;
        gap: clamp(2rem, 5vw, 4rem);
        align-items: start;
      }
      .layout__aside {
        position: sticky;
        top: 6.5rem;
        display: grid;
        gap: var(--space-4);
      }
      .aside-card {
        display: grid;
        gap: var(--space-3);
        padding: var(--space-5);
        background: var(--surface);
        border: 1px solid var(--line-200);
        border-radius: var(--radius-lg);
      }
      .aside-card__title {
        margin: 0;
        font-size: 1.05rem;
      }
      .aside-card__body {
        margin: 0 0 var(--space-2);
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--ink-500);
      }
      .aside-links {
        display: grid;
        gap: var(--space-2);
        font-size: var(--text-sm);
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
export class ProgramDetailComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  readonly slug = input.required<string>();

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly program = signal<Program | null>(null);

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        return;
      }
      this.loading.set(true);
      this.missing.set(false);
      this.content
        .program(slug)
        .pipe(catchError(() => of(null)))
        .subscribe((program) => {
          this.loading.set(false);
          if (!program) {
            this.missing.set(true);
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
    });
  }
}
