import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { GalleryAlbum, GalleryImage } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';

/**
 * Gallery with an accessible lightbox.
 *
 * Uses the <dialog> pattern through the shared ModalComponent: focus is trapped, Escape closes,
 * and the full-size image carries the caption and alt text from the media library.
 */
@Component({
  selector: 'app-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ModalComponent,
    CtaBandComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      eyebrow="Gallery"
      title="Moments from the classroom"
      subtitle="A record of the everyday work — training sessions, reading circles, sports days and graduations."
    />

    <div class="container section">
      @if (loading()) {
        <div class="album-grid">
          <app-skeleton height="16rem" radius="var(--radius-card)" />
          <app-skeleton height="16rem" radius="var(--radius-card)" />
          <app-skeleton height="16rem" radius="var(--radius-card)" />
        </div>
      } @else if (albums().length === 0) {
        <app-empty-state
          icon="camera"
          title="No photographs published yet"
          message="Check back for published photographs from our programmes and community activities."
        />
      } @else {
        <div class="album-list">
          @for (album of albums(); track album.id) {
            <section class="album" [attr.aria-labelledby]="'album-' + album.id">
              <header class="album__header">
                <div>
                  <h2 class="album__title" [id]="'album-' + album.id">{{ album.title }}</h2>
                  @if (album.description) {
                    <p class="album__description">{{ album.description }}</p>
                  }
                </div>
                <span class="album__count"
                  >{{ album.images.length }} image{{ album.images.length === 1 ? '' : 's' }}</span
                >
              </header>

              @if (album.images.length) {
                <ul class="album__grid">
                  @for (image of album.images; track image.id) {
                    <li>
                      <button type="button" class="thumb" (click)="open(image)">
                        <img
                          [src]="image.url"
                          [alt]="image.altText || image.caption || album.title"
                          loading="lazy"
                          decoding="async"
                          width="400"
                          height="300"
                        />
                        <span class="sr-only">View larger image</span>
                      </button>
                    </li>
                  }
                </ul>
              }
            </section>
          }
        </div>
      }
    </div>

    <app-modal
      [open]="!!activeImage()"
      [title]="activeImage()?.caption || activeImage()?.altText || 'Gallery image'"
      size="lg"
      (closed)="close()"
    >
      @if (activeImage()) {
        <figure class="lightbox">
          <img
            [src]="activeImage()!.url"
            [alt]="activeImage()!.altText || ''"
            width="1600"
            height="1200"
            decoding="async"
          />
          @if (activeImage()!.caption) {
            <figcaption>{{ activeImage()!.caption }}</figcaption>
          }
        </figure>
      }
    </app-modal>

    <div class="container">
      <app-cta-band
        eyebrow="Volunteer"
        title="Volunteer with SDDO"
        body="Tutoring, reading circles and sports coaching all need helping hands."
      />
    </div>
  `,
  styles: [
    `
      .album-list {
        display: grid;
        gap: var(--s-12);
      }
      .album__header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--space-3);
        margin-bottom: var(--space-4);
        padding-bottom: var(--space-3);
        border-bottom: 1px solid var(--border-subtle);
      }
      .album__title {
        margin: 0;
        font-size: var(--fs-h3);
      }
      .album__description {
        margin: var(--space-1) 0 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
        max-width: 60ch;
      }
      .album__count {
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--text-faint);
        background: var(--surface-muted);
        padding: var(--s-1) var(--s-3);
        border-radius: var(--radius-pill);
      }
      .album__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr));
        gap: var(--space-3);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .thumb {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        cursor: zoom-in;
        border-radius: var(--radius-control);
        overflow: hidden;
        background: var(--surface-muted);
        aspect-ratio: 4 / 3;
      }
      .thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 350ms ease;
      }
      .thumb:hover img {
        transform: scale(1.04);
      }
      .thumb:focus-visible {
        outline: 3px solid var(--focus-ring);
        outline-offset: 2px;
      }
      .lightbox {
        margin: 0;
        display: grid;
        gap: var(--space-3);
      }
      .lightbox img {
        width: 100%;
        border-radius: var(--radius-control);
      }
      .lightbox figcaption {
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      /* Uses the global three-column grid: auto-fit with a capped floor, so a
         320px screen gets one column instead of three 60px slivers. */
      .album-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
        gap: var(--s-6);
      }
    `,
  ],
})
export class GalleryComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  private readonly publishedAlbums = signal<GalleryAlbum[]>([]);
  protected readonly albums = computed(() =>
    this.publishedAlbums().filter((album) => album.images.length > 0),
  );
  protected readonly activeImage = signal<GalleryImage | null>(null);

  constructor() {
    this.seo.apply({
      title: 'Gallery',
      description:
        'Photographs from our education programmes, training sessions and community events.',
      path: '/gallery',
    });
    this.content
      .gallery()
      .pipe(catchError(() => of([] as GalleryAlbum[])))
      .subscribe((albums) => {
        this.publishedAlbums.set(albums);
        this.loading.set(false);
      });
  }

  open(image: GalleryImage): void {
    this.activeImage.set(image);
  }

  close(): void {
    this.activeImage.set(null);
  }
}
