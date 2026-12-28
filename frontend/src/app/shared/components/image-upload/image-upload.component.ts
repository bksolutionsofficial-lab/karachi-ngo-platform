import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  inject,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { AuthStore } from '../../../core/auth/auth.store';
import { MediaAdminService } from '../../../core/services/content-admin.service';
import { Subscription } from 'rxjs';
import { MediaItem } from '../../../core/models/api.models';

export interface UploadedImage {
  media: MediaItem;
  altText: string;
}

/**
 * Drag-and-drop / click image field with client-side pre-validation.
 *
 * <p>The backend independently validates the magic-byte signature and size, so a client bypass
 * still cannot upload a disguised file. Preview uses an object URL revoked on replacement.
 */
@Component({
  selector: 'app-image-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <div class="uploader">
      <div
        class="uploader__drop"
        [class.uploader__drop--active]="dragActive()"
        [class.uploader__drop--error]="error()"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        @if (previewUrl()) {
          <img [src]="previewUrl()" [alt]="altText()" class="uploader__preview" />
        } @else {
          <div class="uploader__placeholder" aria-hidden="true">
            <span class="uploader__glyph">🖼</span>
          </div>
        }
        <div class="uploader__actions">
          <app-button variant="ghost" size="sm" [loading]="uploading()" (pressed)="pick()">
            {{ previewUrl() ? 'Replace image' : 'Upload image' }}
          </app-button>
          @if (allowLibrary() && store.can('VIEW_MEDIA')) {
            <app-button variant="ghost" size="sm" [disabled]="uploading()" (pressed)="toggleLibrary()">{{ libraryOpen() ? 'Close library' : 'Choose from library' }}</app-button>
          }
          @if (previewUrl() && !uploading()) {
            <app-button variant="quiet" size="sm" (pressed)="clear()">Remove</app-button>
          }
        </div>
        <input
          #fileInput
          type="file"
          class="sr-only"
          [accept]="accept()"
          [attr.aria-label]="label()"
          (change)="onFileSelected($event)"
        />
        @if (!previewUrl()) {
          <p class="uploader__hint">
            Drag an image here, or use the button. JPG, PNG, WebP, GIF or AVIF, up to 10 MB.
          </p>
        }
      </div>

      @if (libraryOpen()) {
        <section class="uploader__library" aria-label="Choose a public image">
          <label [attr.for]="altId + '-search'">Search media library</label>
          <div class="uploader__search">
            <input [id]="altId + '-search'" type="search" [value]="query()" placeholder="Filename or description" (input)="query.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); loadLibrary(0)" />
            <app-button size="sm" variant="outline" (pressed)="loadLibrary(0)">Search</app-button>
          </div>
          @if (libraryLoading()) { <p role="status">Loading images…</p> }
          @else if (libraryError()) { <p role="alert">{{ libraryError() }}</p> }
          @else {
            @if (!images().length) { <p>No public images on this page. Search or try another page.</p> }
            <div class="uploader__library-grid">
              @for (image of images(); track image.id) {
                <button type="button" class="uploader__image-choice" (click)="chooseMedia(image)">
                  <img [src]="image.url" [alt]="image.altText || ''" loading="lazy" />
                  <span>{{ image.originalFilename }}</span>
                </button>
              }
            </div>
            <div class="uploader__paging">
              <app-button size="sm" variant="ghost" [disabled]="libraryPage() === 0" (pressed)="loadLibrary(libraryPage()-1)">Previous</app-button>
              <span>Page {{ libraryPage()+1 }}</span>
              <app-button size="sm" variant="ghost" [disabled]="libraryLast()" (pressed)="loadLibrary(libraryPage()+1)">Next</app-button>
            </div>
          }
          <p class="uploader__hint">Only public images are selectable. Edit image alternative text in Media Library.</p>
        </section>
      }

      @if (error()) {
        <p class="uploader__error" role="alert">{{ error() }}</p>
      }
    </div>
  `,
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent implements OnDestroy {
  protected readonly store = inject(AuthStore);
  private readonly media = inject(MediaAdminService);
  private libraryRequest?: Subscription;
  readonly label = input('Image');
  readonly upload = input.required<(file: File) => void>();
  readonly currentUrl = input<string | null>(null);
  readonly currentAlt = input('');
  readonly accept = input('image/jpeg,image/png,image/webp,image/gif,image/avif');
  readonly uploading = input(false);
  readonly allowLibrary = input(false);
  readonly librarySelected = output<MediaItem>();
  protected readonly libraryOpen = signal(false);
  protected readonly libraryLoading = signal(false);
  protected readonly libraryError = signal('');
  protected readonly images = signal<MediaItem[]>([]);
  protected readonly query = signal('');
  protected readonly libraryPage = signal(0);
  protected readonly libraryLast = signal(true);
  
  protected toggleLibrary(): void {
    this.libraryOpen.update(value => !value);
    if (this.libraryOpen()) this.loadLibrary(0);
    else { this.libraryRequest?.unsubscribe(); this.libraryLoading.set(false); }
  }
  
  protected loadLibrary(page: number): void {
    this.libraryRequest?.unsubscribe();
    this.libraryLoading.set(true);
    this.libraryError.set('');
    this.libraryRequest = this.media.list({q: this.query().trim() || undefined, page, size: 24}).subscribe({
      next: result => {
        this.images.set(result.content.filter(item => item.visibility === 'PUBLIC' && item.contentType.startsWith('image/')));
        this.libraryPage.set(result.page);
        this.libraryLast.set(result.last);
        this.libraryLoading.set(false);
      },
      error: () => { this.libraryError.set('Could not load media library. Try searching again.'); this.libraryLoading.set(false); }
    });
  }

  protected chooseMedia(image: MediaItem): void {
    this.clearPreview();
    this.libraryOpen.set(false);
    this.librarySelected.emit(image);
  }

  ngOnDestroy(): void { this.libraryRequest?.unsubscribe(); this.revokePreview(); }
  private clearPreview(): void { this.revokePreview(); this.localPreview.set(null); }


  readonly fileSelected = output<File>();
  readonly removed = output<void>();
  readonly altTextChange = output<string>();

  readonly altId = `alt-${Math.random().toString(36).slice(2, 8)}`;

  protected readonly dragActive = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly localPreview = signal<string | null>(null);
  protected readonly altText = signal('');

  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  private lastObjectUrl: string | null = null;

  protected previewUrl(): string | null {
    return this.localPreview() ?? this.currentUrl() ?? null;
  }

  protected pick(): void {
    this.fileInputRef()?.nativeElement.click();
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleFile(file);
    }
    input.value = '';
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleFile(file);
    }
  }

  protected onAltInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.altText.set(value);
    this.altTextChange.emit(value);
  }

  protected clear(): void {
    this.revokePreview();
    this.localPreview.set(null);
    this.altText.set('');
    this.error.set(null);
    this.removed.emit();
  }

  private handleFile(file: File): void {
    this.error.set(null);
    const validation = validateImage(file);
    if (validation) {
      this.error.set(validation);
      return;
    }
    this.revokePreview();
    this.localPreview.set(null);
    if (!this.altText() && this.currentAlt()) {
      this.altText.set(this.currentAlt());
    }
    this.fileSelected.emit(file);
    this.upload()(file);
  }

  private revokePreview(): void {
    if (this.lastObjectUrl) {
      URL.revokeObjectURL(this.lastObjectUrl);
      this.lastObjectUrl = null;
    }
  }
}

/** Mirrors the server allow-list so users get instant feedback instead of a rejected request. */
function validateImage(file: File): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
  if (!allowed.includes(file.type)) {
    return 'That file type is not supported. Use JPG, PNG, WebP, GIF or AVIF.';
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'Images must be 10 MB or smaller.';
  }
  if (file.size === 0) {
    return 'That file appears to be empty.';
  }
  return null;
}
