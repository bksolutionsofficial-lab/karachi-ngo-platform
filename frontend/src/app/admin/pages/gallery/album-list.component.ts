import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { GalleryAlbum } from '../../../core/models/content.models';
import { ApiError } from '../../../core/models/api.models';
import { OperationsAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/** Gallery albums. Images are attached on the album screen from the media library. */
@Component({
  selector: 'app-album-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ModalComponent,
    FormFieldComponent,
    IconComponent,
  ],
  template: `
    <app-page-header
      title="Gallery albums"
      subtitle="Photo albums published to the public gallery. Publish only with consent from the people photographed."
      eyebrow="Content"
    >
      @if (store.can('MANAGE_GALLERY')) {
        <app-button size="sm" (pressed)="openCreate()">New album</app-button>
      }
    </app-page-header>

    @if (loading()) {
      <div class="album-grid">
        @for (placeholder of [1, 2, 3]; track placeholder) {
          <app-skeleton height="14rem" radius="var(--radius-card)" />
        }
      </div>
    } @else if (albums().length === 0) {
      <app-empty-state
        icon="camera"
        title="No albums yet"
        message="Create an album, then add images from the media library."
      />
    } @else {
      <ul class="album-grid">
        @for (album of albums(); track album.id) {
          <li class="album-card">
            <a class="album-card__cover" [routerLink]="['/admin/gallery', album.id]">
              @if (album.coverImageUrl) {
                <img [src]="album.coverImageUrl" alt="" loading="lazy" />
              } @else {
                <span class="album-card__placeholder" aria-hidden="true"
                  ><app-icon name="image" [size]="26"
                /></span>
              }
              <span class="album-card__count">{{ album.imageCount }} images</span>
            </a>
            <div class="album-card__body">
              <div class="album-card__head">
                <h2 class="album-card__title">
                  <a [routerLink]="['/admin/gallery', album.id]">{{ album.title }}</a>
                </h2>
                <app-badge [status]="album.status" />
              </div>
              @if (album.description) {
                <p class="album-card__description">{{ album.description }}</p>
              }
              <div class="album-card__actions">
                <a class="row-link" [routerLink]="['/admin/gallery', album.id]">Manage images</a>
                @if (store.can('MANAGE_GALLERY')) {
                  <button
                    type="button"
                    class="row-link row-link--button"
                    (click)="togglePublish(album)"
                  >
                    {{ album.status === 'PUBLISHED' ? 'Unpublish' : 'Publish' }}
                  </button>
                }
                @if (store.can('MANAGE_GALLERY')) {
                  <button
                    type="button"
                    class="row-link row-link--button row-link--danger"
                    (click)="remove(album)"
                  >
                    Delete
                  </button>
                }
              </div>
            </div>
          </li>
        }
      </ul>
    }

    <app-modal
      [open]="editorOpen()"
      title="New album"
      description="Create the album first; images are added on the next screen."
      (closed)="editorOpen.set(false)"
    >
      <form [formGroup]="form" (ngSubmit)="create()">
        <app-form-field label="Album title" inputId="album-title" [required]="true">
          <input
            id="album-title"
            type="text"
            formControlName="title"
            placeholder="e.g. Reading circles, 2026"
          />
        </app-form-field>
        <app-form-field
          label="Slug"
          inputId="album-slug"
          [required]="true"
          hint="Lowercase, hyphen separated."
        >
          <input id="album-slug" type="text" formControlName="slug" />
        </app-form-field>
        <app-form-field label="Description" inputId="album-desc" [maxLength]="600">
          <textarea id="album-desc" formControlName="description" rows="3"></textarea>
        </app-form-field>
        <app-form-field label="Sort order" inputId="album-sort">
          <input id="album-sort" type="number" formControlName="sortOrder" min="0" />
        </app-form-field>
      </form>

      <div modal-footer>
        <app-button variant="ghost" (pressed)="editorOpen.set(false)">Cancel</app-button>
        <app-button [loading]="saving()" (pressed)="create()">Create album</app-button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .album-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
        gap: var(--space-4);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .album-card {
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .album-card__cover {
        position: relative;
        display: block;
        aspect-ratio: 16 / 10;
        background: var(--surface-muted);
        overflow: hidden;
      }
      .album-card__cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .album-card__placeholder {
        display: grid;
        place-items: center;
        height: 100%;
        font-size: 2rem;
        background: var(--surface-muted);
      }
      .album-card__count {
        position: absolute;
        bottom: 0.5rem;
        right: 0.5rem;
        padding: 0.15rem 0.5rem;
        border-radius: var(--radius-pill);
        background: rgb(16 31 28 / 72%);
        color: #fff;
        font-size: 0.62rem;
        font-weight: 700;
      }
      .album-card__body {
        padding: var(--space-4);
        display: grid;
        gap: var(--space-2);
        flex: 1;
      }
      .album-card__head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--space-2);
      }
      .album-card__title {
        margin: 0;
        font-size: 1rem;
      }
      .album-card__title a {
        color: var(--text-strong);
        text-decoration: none;
      }
      .album-card__title a:hover {
        color: var(--brand-primary);
      }
      .album-card__description {
        margin: 0;
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .album-card__actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-3);
        margin-top: auto;
        padding-top: var(--space-2);
      }
      .row-link--danger {
        color: var(--danger);
      }
    `,
  ],
})
export class AlbumListComponent {
  private readonly operations = inject(OperationsAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly editorOpen = signal(false);
  protected readonly albums = signal<GalleryAlbum[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(160)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    description: ['', [Validators.maxLength(600)]],
    sortOrder: [0],
  });

  constructor() {
    this.load();
  }

  protected openCreate(): void {
    this.form.reset({ title: '', slug: '', description: '', sortOrder: 0 });
    this.editorOpen.set(true);
  }

  protected create(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.operations.createAlbum(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.editorOpen.set(false);
        this.toast.success('Album created', 'Now add images to it.');
        this.load();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Could not create the album', error.message);
      },
    });
  }

  protected togglePublish(album: GalleryAlbum): void {
    const publishing = album.status !== 'PUBLISHED';
    this.operations.publishAlbum(album.id, publishing).subscribe({
      next: () => {
        this.toast.success(publishing ? 'Album published' : 'Album unpublished');
        this.load();
      },
      error: (error: ApiError) => this.toast.error('Action failed', error.message),
    });
  }

  protected async remove(album: GalleryAlbum): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: `Delete “${album.title}”?`,
      message:
        'The album and its image associations are removed. The image files stay in the media library.',
      confirmLabel: 'Delete album',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.operations.deleteAlbum(album.id).subscribe({
      next: () => {
        this.toast.success('Album deleted');
        this.load();
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.operations
      .albums()
      .pipe(catchError(() => of([] as GalleryAlbum[])))
      .subscribe((albums) => {
        this.albums.set(albums);
        this.loading.set(false);
      });
  }
}
