import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Program } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { DetailLayoutComponent } from '../../components/detail-layout/detail-layout.component';

/** Single programme. */
@Component({
  selector: 'app-program-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    RichTextComponent,
    CtaBandComponent,
    SkeletonComponent,
    NotFoundComponent,
    DetailLayoutComponent,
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
      />
      <app-detail-layout
        [crumbs]="crumbs()"
        ctaTitle="Support this programme"
        ctaBody="Contributions are recorded against programme costs and reported in our annual report."
        [actions]="actions()"
        backLink="/programs"
        backLabel="All programmes"
        [backLinks]="[{ label: 'Ask a question', link: '/contact' }]"
      >
        <app-rich-text [content]="program()!.descriptionHtml" />
      </app-detail-layout>

      <div class="container">
        <app-cta-band />
      </div>
    }
  `,
  styles: [
    `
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

  /** The trail back to the listing. The current page is the heading, not a crumb. */
  protected readonly crumbs = computed(() => [
    { label: 'Home', link: '/' },
    { label: 'Programmes', link: '/programs' },
    { label: this.program()?.title ?? 'Programme' },
  ]);

  protected readonly actions = computed(() => [
    { label: 'How to donate', link: '/donation-information' },
    { label: 'Volunteer with us', link: '/volunteer', variant: 'ghost' as const },
  ]);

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
