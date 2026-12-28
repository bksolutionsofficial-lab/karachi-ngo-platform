import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { EventItem } from '../../../core/models/content.models';
import {
  OperationsAdminService,
  MediaAdminService,
} from '../../../core/services/content-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ApiError, PublishStatus } from '../../../core/models/api.models';

/**
 * Event editor — create and edit share one form.
 *
 * Saving keeps the item as a draft; publishing is a deliberate second action so nothing reaches the
 * public site by accident. The CanDeactivate guard asks before discarding unsaved edits.
 */
@Component({
  selector: 'app-event-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    PageHeaderComponent,
    FormFieldComponent,
    RichTextEditorComponent,
    ImageUploadComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
    BadgeComponent,
  ],
  templateUrl: './event-form.html',
  styleUrl: './event-form.scss',
})
export class EventFormComponent {
  private readonly service = inject(OperationsAdminService);
  private readonly media = inject(MediaAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly entity = signal<EventItem | null>(null);
  protected readonly dirty = signal(false);

  protected readonly isEdit = computed(() => !!this.entity());

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    slug: [
      '',
      [
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        Validators.maxLength(160),
      ],
    ],
    shortDescription: ['', [Validators.maxLength(500)]],
    descriptionHtml: [''],
    coverImageId: [null as number | null],
    coverImageUrl: [null as string | null],
    featured: [false],
    sortOrder: [0, [Validators.min(0), Validators.max(9999)]],
    seoTitle: ['', [Validators.maxLength(160)]],
    seoDescription: ['', [Validators.maxLength(320)]],
    locationName: ['', [Validators.maxLength(200)]],
    address: ['', [Validators.maxLength(400)]],
    startsAt: ['', [Validators.required]],
    endsAt: [''],
    capacity: [null as number | null],
    registrationUrl: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.dirty.set(true));
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.load(Number(id));
      } else {
        this.entity.set(null);
        this.dirty.set(false);
      }
    });
  }

  /** Consumed by the unsaved-changes route guard. */
  hasUnsavedChanges(): boolean {
    return this.dirty() && !this.saving();
  }

  protected save(publish = false): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Please complete the required fields.');
      return;
    }
    this.error.set(null);
    this.saving.set(true);
    const payload = this.buildPayload();
    const existing = this.entity();
    const request = existing
      ? this.service.updateEvent(existing.id, payload)
      : this.service.createEvent(payload);

    request.subscribe({
      next: (saved) => {
        this.entity.set(saved);
        this.dirty.set(false);
        if (publish) {
          this.service.publishEvent(saved.id, true).subscribe({
            next: (published) => {
              this.saving.set(false);
              this.entity.set(published);
              this.toast.success('Published', 'It is now visible on the public site.');
              void this.router.navigate(['/admin/events']);
            },
            error: (error: ApiError) => {
              this.saving.set(false);
              this.toast.error('Saved as draft, but publishing failed', error.message);
            },
          });
          return;
        }
        this.saving.set(false);
        this.toast.success(existing ? 'Saved' : 'Draft created');
        if (!existing) {
          void this.router.navigate(['/admin/events', saved.id], { replaceUrl: true });
        }
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.applyServerErrors(error);
      },
    });
  }

  protected togglePublish(): void {
    const entity = this.entity();
    if (!entity) {
      return;
    }
    const publish = entity.status !== 'PUBLISHED';
    this.saving.set(true);
    this.service.publishEvent(entity.id, publish).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.entity.set(updated);
        this.toast.success(publish ? 'Published' : 'Unpublished');
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Action failed', error.message);
      },
    });
  }

  protected selectImage(media: {id: number; url: string}): void {
    this.form.patchValue({coverImageId: media.id, coverImageUrl: media.url});
  }

  protected uploadImage(file: File): void {
    this.uploading.set(true);
    this.media
      .upload(file, { category: 'EVENT', altText: this.form.controls.title.value })
      .subscribe({
        next: (media) => {
          this.uploading.set(false);
          this.form.patchValue({ coverImageId: media.id, coverImageUrl: media.url } as never);
          this.toast.success('Image uploaded');
        },
        error: (error: ApiError) => {
          this.uploading.set(false);
          this.toast.error('Upload failed', error.message);
        },
      });
  }

  protected clearImage(): void {
    this.form.patchValue({ coverImageId: null, coverImageUrl: null } as never);
  }

  protected onTitleBlur(): void {
    if (this.isEdit() || (this.form.controls as Record<string, unknown>)['slug']) {
      return;
    }
  }

  protected buildPayload(): Partial<EventItem> {
    const value = this.form.getRawValue() as Record<string, unknown>;
    return {...value, startsAt: value['startsAt'] ? new Date(String(value['startsAt'])).toISOString() : null, endsAt: value['endsAt'] ? new Date(String(value['endsAt'])).toISOString() : null, status: this.entity()?.status ?? 'DRAFT'} as Partial<EventItem>;
  }

  private load(id: number): void {
    this.loading.set(true);
    this.service
      .event(id)
      .pipe(catchError(() => of(null)))
      .subscribe((entity) => {
        this.loading.set(false);
        if (!entity) {
          this.toast.error('Not found', 'It may have been deleted.');
          void this.router.navigate(['/admin/events']);
          return;
        }
        this.entity.set(entity);
        this.patch(entity);
        queueMicrotask(() => this.dirty.set(false));
      });
  }

  protected patch(entity: EventItem): void {
    const asLocal = (value: string | null) => {
      if (!value) return '';
      const date = new Date(value);
      return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    this.form.patchValue({...entity, startsAt: asLocal(entity.startsAt), endsAt: asLocal(entity.endsAt)} as never, { emitEvent: false });
  }

  private applyServerErrors(error: ApiError): void {
    for (const detail of error.fieldErrors ?? []) {
      this.form.get(detail.field)?.setErrors({ server: detail.message });
    }
    this.error.set(error.message || 'The item could not be saved.');
  }
}
