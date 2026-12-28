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
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { PublicPage } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { EditorialBodyComponent } from '../../components/editorial-body/editorial-body.component';
import { PHOTO, PHOTO_ALT } from '../../utils/photo-fallback';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { NotFoundComponent } from '../not-found/not-found.component';

/**
 * Generic CMS page renderer.
 *
 * Handles any slug an editor creates in the admin panel — no code change required. A slug held in
 * route `data` (used by the legal pages) takes precedence over the URL parameter.
 */
@Component({
  selector: 'app-cms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    RichTextComponent,
    EditorialBodyComponent,
    SkeletonComponent,
    NotFoundComponent,
    ButtonComponent,
    DatePipe,
  ],
  template: `
    @if (loading()) {
      <div [class.container]="!embedded()" [class.section]="!embedded()" aria-busy="true">
        <app-skeleton height="2.5rem" width="min(20rem, 100%)" />
        <div class="cms-skeleton">
          <app-skeleton height="1rem" />
          <app-skeleton height="1rem" width="92%" />
          <app-skeleton height="1rem" width="80%" />
          <app-skeleton height="1rem" width="88%" />
        </div>
      </div>
    } @else if (failed()) {
      @if (!embedded()) {
        <app-page-hero [title]="fallbackTitle()" [listing]="true" />
      }
      <div [class.container]="!embedded()" [class.section]="!embedded()">
        <div class="cms-empty" role="status">
          <p>We could not load this content right now. Please try again.</p>
          <app-button variant="ghost" (pressed)="retryPage()">Try again</app-button>
        </div>
      </div>
    } @else if (missing()) {
      @if (embedded()) {
        <p class="cms-empty">Further information will be published here when available.</p>
      } @else {
        <app-not-found />
      }
    } @else {
      @if (!embedded()) {
        <app-page-hero
          [title]="page()!.title"
          [subtitle]="page()!.subtitle ?? page()!.excerpt ?? ''"
          [imageUrl]="page()!.heroImageUrl"
          [imageAlt]="page()!.title"
          [editorial]="editorial()"
          [crumbs]="editorial() ? [{ label: 'Home', link: '/' }, { label: page()!.title }] : []"
          [fallbackImageUrl]="profilePhoto()"
          [fallbackImageAlt]="profilePhotoAlt"
        />
      }
      <div [class.container]="!embedded()" [class.section]="!embedded()">
        <div class="cms-body" [class.prose]="!editorial()">
          @if (editorial()) {
            <app-editorial-body [content]="page()!.contentHtml" [profile]="!embedded()" />
          } @else {
            <app-rich-text [content]="page()!.contentHtml" />
          }
          @if (page()!.updatedAt) {
            <footer class="cms-body__footer">
              Last updated
              <time [attr.datetime]="page()!.updatedAt">{{
                page()!.updatedAt | date: 'd MMMM y'
              }}</time>
            </footer>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .cms-empty {
        padding: var(--space-5);
        border: var(--card-border);
        border-radius: var(--radius-card);
        color: var(--text-muted);
      }
      .cms-skeleton {
        display: grid;
        gap: var(--s-3);
        margin-top: var(--s-8);
      }
      /* The prose primitive supplies the measure and rhythm; the page only
         needs to centre that measure. */
      .cms-body {
        margin-inline: auto;
      }
      .cms-body__footer {
        margin-top: var(--space-7);
        padding-top: var(--space-4);
        border-top: 1px solid var(--border-subtle);
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
    `,
  ],
})
export class CmsPageComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  /** Bound from the route via withComponentInputBinding. */
  readonly slug = input<string>('');
  readonly editorial = input(false);
  readonly embedded = input(false);
  protected readonly profilePhoto = computed(() =>
    this.slug() === 'our-team' ? null : PHOTO.community,
  );
  protected readonly profilePhotoAlt = PHOTO_ALT[PHOTO.community];

  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly failed = signal(false);
  protected readonly fallbackTitle = computed(
    () =>
      this.slug()
        .split('-')
        .filter(Boolean)
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(' ') || 'Information',
  );
  protected retryPage(): void {
    this.load(this.slug());
  }
  protected readonly page = signal<PublicPage | null>(null);

  constructor() {
    // `withComponentInputBinding()` pushes the :slug parameter (or the `data.slug` an explicit
    // route declares) into the `slug` input, and it does so again on every navigation — including
    // /pages/a → /pages/b, which would otherwise show the first page's content. Reading the input
    // signal is therefore both simpler and more correct than reading route snapshots in an effect.
    effect(() => {
      const slug = this.slug();
      if (!slug) {
        this.loading.set(false);
        this.missing.set(true);
        return;
      }
      this.load(slug);
    });
  }

  private load(slug: string): void {
    this.loading.set(true);
    this.missing.set(false);
    this.failed.set(false);
    this.content
      .page(slug)
      .pipe(
        catchError((error: { status?: number }) => {
          if (error?.status !== 404) this.failed.set(true);
          return of(null);
        }),
      )
      .subscribe((page) => {
        this.loading.set(false);
        if (!page) {
          this.missing.set(!this.failed());
          if (!this.embedded()) this.seo.apply({ title: this.failed() ? "Page unavailable" : "Page not found", noIndex: true });
          return;
        }
        this.page.set(page);
        if (!this.embedded())
          this.seo.apply({
            title: page.seoTitle || page.title,
            description: page.seoDescription ?? page.excerpt ?? '',
            image: page.ogImageUrl ?? page.heroImageUrl,
            path: slug === "become-a-partner" ? "/partner" : slug === "our-impact" ? "/impact" : ["financial-transparency", "donation-information", "about", "mission-vision", "our-story", "our-team", "success-stories", "privacy-policy", "terms-and-conditions"].includes(slug) ? `/${slug}` : `/pages/${slug}`,
            noIndex: page.noIndex,
          });
      });
  }
}
