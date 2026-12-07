import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '../button/button.component';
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
            {{ previewUrl() ? 'Replace image' : 'Choose image' }}
          </app-button>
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

      @if (previewUrl()) {
        <label class="uploader__alt-label" [attr.for]="altId">Alternative text</label>
        <input
          class="uploader__alt"
          [id]="altId"
          type="text"
          [value]="altText()"
          maxlength="250"
          placeholder="Describe the image for screen-reader users and search engines"
          (input)="onAltInput($event)"
        />
      }

      @if (error()) {
        <p class="uploader__error" role="alert">{{ error() }}</p>
      }
    </div>
  `,
  styleUrl: './image-upload.component.scss',
})
export class ImageUploadComponent {
  readonly label = input('Image');
  readonly upload = input.required<(file: File) => void>();
  readonly currentUrl = input<string | null>(null);
  readonly currentAlt = input('');
  readonly accept = input('image/jpeg,image/png,image/webp,image/gif,image/avif');
  readonly uploading = input(false);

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
    this.lastObjectUrl = URL.createObjectURL(file);
    this.localPreview.set(this.lastObjectUrl);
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
