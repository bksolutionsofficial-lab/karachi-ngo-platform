import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Project } from '../../../core/models/content.models';
import {
  ProgrammeAdminService,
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
 * Project editor — create and edit share one form.
 *
 * Saving keeps the item as a draft; publishing is a deliberate second action so nothing reaches the
 * public site by accident. The CanDeactivate guard asks before discarding unsaved edits.
 */
@Component({
  selector: 'app-project-form',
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
  templateUrl: './project-form.html',
  styleUrl: './project-form.scss',
})
export class ProjectFormComponent {
  private readonly service = inject(ProgrammeAdminService);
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
  protected readonly entity = signal<Project | null>(null);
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
    categoryId: [null as number | null],
    programId: [null as number | null],
    newCategory: [''],
    location: ['', [Validators.maxLength(200)]],
    status: ['PLANNED'],
    startDate: [''],
    endDate: [''],
    budgetAmount: [null as number | null],
    spentAmount: [null as number | null],
    beneficiaryCount: [null as number | null],
  });

  protected readonly categories = signal<import('../../../core/models/content.models').ProjectCategory[]>([]);
  protected readonly programs = signal<import('../../../core/models/content.models').Program[]>([]);

  protected createCategory(): void {
    const name = this.form.controls.newCategory.value.trim();
    if (!name) return;
    this.service.createProjectCategory(name).subscribe({
      next: category => {
        this.categories.update(items => [...items, category]);
        this.form.patchValue({ categoryId: category.id, newCategory: '' });
        this.toast.success('Category added');
      },
      error: (error: ApiError) => this.toast.error('Category could not be added', error.message),
    });
  }

  constructor() {
    this.service.projectCategories().subscribe({next: items => this.categories.set(items), error: () => undefined});
    this.service.programs({page: 0, size: 100}).subscribe({next: result => this.programs.set(result.content), error: () => undefined});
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
      ? this.service.updateProject(existing.id, payload)
      : this.service.createProject(payload);

    request.subscribe({
      next: (saved) => {
        this.entity.set(saved);
        this.dirty.set(false);
        if (publish) {
          this.service.publishProject(saved.id, true).subscribe({
            next: (published) => {
              this.saving.set(false);
              this.entity.set(published);
              this.toast.success('Published', 'It is now visible on the public site.');
              void this.router.navigate(['/admin/projects']);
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
          void this.router.navigate(['/admin/projects', saved.id], { replaceUrl: true });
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
    const publish = entity.publishStatus !== 'PUBLISHED';
    this.saving.set(true);
    this.service.publishProject(entity.id, publish).subscribe({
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
      .upload(file, { category: 'PROJECT', altText: this.form.controls.title.value })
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

  protected buildPayload(): Partial<Project> {
    const value = this.form.getRawValue() as Record<string, unknown>;
    delete value['newCategory'];
    return {...value, startDate: value['startDate'] || null, endDate: value['endDate'] || null} as Partial<Project>;
  }

  private load(id: number): void {
    this.loading.set(true);
    this.service
      .project(id)
      .pipe(catchError(() => of(null)))
      .subscribe((entity) => {
        this.loading.set(false);
        if (!entity) {
          this.toast.error('Not found', 'It may have been deleted.');
          void this.router.navigate(['/admin/projects']);
          return;
        }
        this.entity.set(entity);
        this.patch(entity);
        queueMicrotask(() => this.dirty.set(false));
      });
  }

  protected patch(entity: Project): void {
    this.form.patchValue(entity as never, { emitEvent: false });
  }

  private applyServerErrors(error: ApiError): void {
    for (const detail of error.fieldErrors ?? []) {
      this.form.get(detail.field)?.setErrors({ server: detail.message });
    }
    this.error.set(error.message || 'The item could not be saved.');
  }
}
