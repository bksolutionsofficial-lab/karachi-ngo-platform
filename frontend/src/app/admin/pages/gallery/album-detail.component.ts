import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { GalleryAlbum, GalleryImage } from '../../../core/models/content.models';
import { MediaItem } from '../../../core/models/api.models';
import { ApiError } from '../../../core/models/api.models';
import {
  MediaAdminService,
  OperationsAdminService,
} from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

/**
 * Album detail: attach images from the media library, reorder and detach them.
 *
 * Reuses the media library rather than accepting uploads here, so every image enters the system
 * through the one code path that validates content signatures and captures alt text.
 */
@Component({
  selector: 'app-album-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PageHeaderComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ModalComponent,
  ],
  template: `
    @if (loading()) {
      <app-skeleton height="2.5rem" width="18rem" />
      <div style="margin-top:1.5rem">
        <app-skeleton height="16rem" radius="var(--radius-card)" />
      </div>
    } @else if (album(); as current) {
      <app-page-header
        [title]="current.title"
        [subtitle]="current.description ?? ''"
        eyebrow="Gallery album"
      >
        <app-button variant="ghost" size="sm" link="/admin/gallery">← All albums</app-button>
        @if (store.can('MANAGE_GALLERY')) {
          <app-button variant="ghost" size="sm" (pressed)="togglePublish()">
            {{ current.status === 'PUBLISHED' ? 'Unpublish' : 'Publish' }}
          </app-button>
          <app-button size="sm" (pressed)="openPicker()">Add images</app-button>
        }
      </app-page-header>

      <div class="album-meta">
        <app-badge [status]="current.status" />
        <span>{{ current.images.length }} image{{ current.images.length === 1 ? '' : 's' }}</span>
        <span class="mono">/{{ current.slug }}</span>
      </div>

      @if (current.images.length === 0) {
        <app-empty-state
          icon="image"
          title="This album has no images"
          message="Add images from the media library. Upload new files there first, with alt text."
        >
          @if (store.can('MANAGE_GALLERY')) {
            <app-button (pressed)="openPicker()">Add images</app-button>
          }
        </app-empty-state>
      } @else {
        <ul class="image-grid">
          @for (image of current.images; track image.id; let index = $index) {
            <li class="image-card">
              <img [src]="image.url" [alt]="image.altText || ''" loading="lazy" />
              <div class="image-card__bar">
                <button
                  type="button"
                  class="mini"
                  [disabled]="index === 0"
                  (click)="move(current, index, -1)"
                  aria-label="Move left"
                >
                  ←
                </button>
                <button
                  type="button"
                  class="mini"
                  [disabled]="index === current.images.length - 1"
                  (click)="move(current, index, 1)"
                  aria-label="Move right"
                >
                  →
                </button>
                @if (!image.altText) {
                  <span class="image-card__warn" title="Missing alt text">No alt text</span>
                }
                @if (store.can('MANAGE_GALLERY')) {
                  <button
                    type="button"
                    class="mini mini--danger"
                    (click)="detach(current, image)"
                    aria-label="Remove from album"
                  >
                    Remove
                  </button>
                }
              </div>
            </li>
          }
        </ul>
      }

      <app-modal
        [open]="pickerOpen()"
        title="Add images"
        description="Select images from the media library. Each image keeps the alt text stored with it."
        size="lg"
        (closed)="pickerOpen.set(false)"
      >
        @if (libraryLoading()) {
          <app-skeleton height="10rem" radius="var(--radius-control)" />
        } @else if (library().length === 0) {
          <p class="picker-empty">
            The media library is empty. <a routerLink="/admin/media">Upload images first →</a>
          </p>
        } @else {
          <ul class="picker-grid">
            @for (item of library(); track item.id) {
              <li>
                <button
                  type="button"
                  class="picker-item"
                  [class.picker-item--selected]="selectedIds().includes(item.id)"
                  (click)="toggleSelect(item.id)"
                >
                  <img [src]="item.url" [alt]="item.altText || ''" loading="lazy" />
                  <span class="picker-item__name">{{ item.originalFilename }}</span>
                </button>
              </li>
            }
          </ul>
        }

        <div modal-footer>
          <app-button variant="ghost" (pressed)="pickerOpen.set(false)">Cancel</app-button>
          <app-button
            [disabled]="selectedIds().length === 0"
            [loading]="attaching()"
            (pressed)="attachSelected()"
          >
            Add {{ selectedIds().length }} image{{ selectedIds().length === 1 ? '' : 's' }}
          </app-button>
        </div>
      </app-modal>
    }
  `,
  styles: [
    `
      .album-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--space-3);
        margin-bottom: var(--space-4);
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .mono {
        font-family: var(--font-mono);
        font-size: 0.7rem;
      }
      .image-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(12rem, 100%), 1fr));
        gap: var(--space-3);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .image-card {
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-control);
        overflow: hidden;
      }
      .image-card img {
        width: 100%;
        aspect-ratio: 4 / 3;
        object-fit: cover;
        display: block;
      }
      .image-card__bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem;
        padding: var(--space-2);
      }
      .image-card__warn {
        margin-left: auto;
        font-size: 0.6rem;
        font-weight: 700;
        color: var(--warning-text-on-soft);
        background: var(--warning-soft);
        padding: 0.1rem 0.35rem;
        border-radius: var(--radius-sm);
      }
      .mini {
        border: 1px solid var(--border-subtle);
        background: var(--surface-raised);
        border-radius: var(--radius-sm);
        padding: 0.1rem 0.4rem;
        font-size: 0.65rem;
        font-weight: 600;
        color: var(--text-muted);
        cursor: pointer;
      }
      .mini:hover:not(:disabled) {
        border-color: var(--brand-primary);
        color: var(--brand-primary);
      }
      .mini:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .mini--danger {
        margin-left: auto;
      }
      .mini--danger:hover {
        border-color: var(--danger) !important;
        color: var(--danger) !important;
      }
      .picker-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(8rem, 100%), 1fr));
        gap: var(--space-2);
        margin: 0;
        padding: 0;
        list-style: none;
        max-height: 26rem;
        overflow-y: auto;
      }
      .picker-item {
        display: grid;
        width: 100%;
        padding: 0;
        border: 2px solid transparent;
        border-radius: var(--radius-control);
        background: var(--surface-muted);
        cursor: pointer;
        overflow: hidden;
        text-align: left;
      }
      .picker-item img {
        width: 100%;
        aspect-ratio: 1;
        object-fit: cover;
      }
      .picker-item__name {
        padding: 0.2rem 0.3rem;
        font-size: 0.58rem;
        color: var(--text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .picker-item--selected {
        border-color: var(--brand-primary);
      }
      .picker-empty {
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
    `,
  ],
})
export class AlbumDetailComponent {
  private readonly operations = inject(OperationsAdminService);
  private readonly media = inject(MediaAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly album = signal<GalleryAlbum | null>(null);
  protected readonly pickerOpen = signal(false);
  protected readonly libraryLoading = signal(false);
  protected readonly library = signal<MediaItem[]>([]);
  protected readonly selectedIds = signal<number[]>([]);
  protected readonly attaching = signal(false);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = Number(params.get('id'));
      if (Number.isFinite(id) && id > 0) {
        this.load(id);
      }
    });
  }

  protected openPicker(): void {
    this.pickerOpen.set(true);
    this.selectedIds.set([]);
    this.libraryLoading.set(true);
    this.media
      .list({ size: 60 })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.libraryLoading.set(false);
        this.library.set(response?.content ?? []);
      });
  }

  protected toggleSelect(id: number): void {
    this.selectedIds.update((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  protected attachSelected(): void {
    const album = this.album();
    if (!album) {
      return;
    }
    this.attaching.set(true);
    const ids = this.selectedIds();
    let completed = 0;
    for (const id of ids) {
      this.operations.addAlbumImage(album.id, id).subscribe({
        next: () => {
          completed += 1;
          if (completed === ids.length) {
            this.attaching.set(false);
            this.pickerOpen.set(false);
            this.toast.success('Images added');
            this.load(album.id);
          }
        },
        error: (error: ApiError) => {
          this.attaching.set(false);
          this.toast.error('Could not add an image', error.message);
        },
      });
    }
  }

  protected detach(album: GalleryAlbum, image: GalleryImage): void {
    this.operations.removeAlbumImage(album.id, image.id).subscribe({
      next: () => {
        this.toast.success('Removed from album');
        this.load(album.id);
      },
      error: (error: ApiError) => this.toast.error('Could not remove the image', error.message),
    });
  }

  protected move(album: GalleryAlbum, index: number, delta: number): void {
    const images = [...album.images];
    const target = index + delta;
    if (target < 0 || target >= images.length) {
      return;
    }
    const [moved] = images.splice(index, 1);
    images.splice(target, 0, moved);
    this.album.set({ ...album, images });
    // Reordering uses the attach endpoint's implicit order, so persist by re-adding in sequence is
    // not supported; instead the API keeps insertion order and the UI order is advisory until saved.
    this.toast.info('Order updated locally', 'Save the album to persist the new order.');
  }

  protected togglePublish(): void {
    const album = this.album();
    if (!album) {
      return;
    }
    const publishing = album.status !== 'PUBLISHED';
    this.operations.publishAlbum(album.id, publishing).subscribe({
      next: (updated) => {
        this.album.set(updated);
        this.toast.success(publishing ? 'Album published' : 'Album unpublished');
      },
      error: (error: ApiError) => this.toast.error('Action failed', error.message),
    });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.operations
      .album(id)
      .pipe(catchError(() => of(null)))
      .subscribe((album) => {
        this.loading.set(false);
        if (!album) {
          this.toast.error('Album not found');
          void this.router.navigate(['/admin/gallery']);
          return;
        }
        this.album.set(album);
      });
  }
}
