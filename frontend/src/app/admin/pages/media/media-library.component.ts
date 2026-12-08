import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { MediaItem, PageResponse } from '../../../core/models/api.models';
import { MediaAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ApiError } from '../../../core/models/api.models';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/**
 * Media library.
 *
 * <p>Uploads are validated on the server by inspecting the file's magic bytes — not the extension or
 * the browser-supplied MIME type — against an allow-list, and stored outside the web root. This
 * screen performs a matching client-side check for immediate feedback but never trusts itself.
 *
 * <p>Alt text is a first-class field: an image without it is an accessibility defect, so the editor
 * prompts for it and the grid flags missing alt text visually.
 */
@Component({
  selector: 'app-media-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
    EmptyStateComponent,
    PaginationComponent,
    FormFieldComponent,
    ModalComponent,
    IconComponent,
  ],
  templateUrl: './media-library.component.html',
  styleUrl: './media-library.component.scss',
})
export class MediaLibraryComponent {
  private readonly mediaService = inject(MediaAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly uploadingCount = signal(0);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<PageResponse<MediaItem> | null>(null);
  protected readonly dragActive = signal(false);

  protected readonly detailOpen = signal(false);
  protected readonly selected = signal<MediaItem | null>(null);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    category: [''],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    altText: [''],
    caption: [''],
    category: [''],
    visibility: ['PUBLIC'],
  });

  protected readonly items = computed(() => this.page()?.content ?? []);
  protected readonly total = computed(() => this.page()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.page()?.page ?? 0);
  protected readonly totalPages = computed(() => this.page()?.totalPages ?? 1);
  protected readonly categories = computed(() => {
    const found = new Set(
      this.items()
        .map((item) => item.category)
        .filter(Boolean),
    );
    return [...found].sort();
  });

  constructor() {
    this.load(0);
  }

  protected reload(page: number): void {
    this.load(page);
  }

  protected onSearch(): void {
    this.load(0);
  }

  protected onFilesChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) {
      this.uploadFiles(files);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length) {
      this.uploadFiles(files);
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
  }

  protected openDetail(item: MediaItem): void {
    this.selected.set(item);
    this.editForm.setValue({
      altText: item.altText ?? '',
      caption: item.caption ?? '',
      category: item.category ?? '',
      visibility: item.visibility,
    });
    this.detailOpen.set(true);
  }

  protected saveDetail(): void {
    const item = this.selected();
    if (!item) {
      return;
    }
    this.mediaService.update(item.id, this.editForm.getRawValue()).subscribe({
      next: () => {
        this.detailOpen.set(false);
        this.toast.success('Image details saved');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Save failed', error.message),
    });
  }

  protected async remove(item: MediaItem): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this file?',
      message:
        'If the image is used on a published page, that page will show a broken image. Check usage before deleting.',
      confirmLabel: 'Delete file',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.mediaService.delete(item.id).subscribe({
      next: () => {
        this.toast.success('File deleted');
        this.detailOpen.set(false);
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(0)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected copyUrl(item: MediaItem): void {
    void navigator.clipboard
      .writeText(item.url)
      .then(() => this.toast.success('URL copied'))
      .catch(() => this.toast.warning('Copy failed', item.url));
  }

  private uploadFiles(files: File[]): void {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    for (const file of files) {
      if (!allowed.includes(file.type)) {
        this.toast.error('Unsupported file', `${file.name} is not JPG, PNG, WebP, GIF or AVIF.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        this.toast.error('File too large', `${file.name} exceeds the 10 MB limit.`);
        continue;
      }
      this.uploadingCount.update((count) => count + 1);
      this.mediaService.upload(file, { category: 'GENERAL' }).subscribe({
        next: () => {
          this.uploadingCount.update((count) => Math.max(0, count - 1));
          this.load(0);
        },
        error: (error: ApiError) => {
          this.uploadingCount.update((count) => Math.max(0, count - 1));
          this.toast.error('Upload failed', `${file.name}: ${error.message}`);
        },
      });
    }
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, category } = this.filters.getRawValue();
    this.mediaService
      .list({ q: q || undefined, category: category || undefined, page, size: 24 })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('The media library could not be loaded.');
          return;
        }
        this.page.set(response);
      });
  }
}
