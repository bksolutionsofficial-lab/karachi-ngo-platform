import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CmsPage, PageRevision } from '../../../core/models/content.models';
import { CmsAdminService, MediaAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ApiError } from '../../../core/models/api.models';

/**
 * CMS page editor.
 *
 * <p>Handles create and edit with the same form. SEO fields are separated from body content because
 * they are frequently edited by a different person; both are validated before saving. The body is
 * HTML from the rich-text editor and is re-sanitised by the server.
 *
 * <p>Publishing is a separate action from saving so a draft can be reviewed before it goes live.
 * The dirty-state guard warns before navigating away from unsaved work.
 */
@Component({
  selector: 'app-cms-page-editor',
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
  templateUrl: './page-editor.component.html',
  styleUrl: './page-editor.component.scss',
})
export class CmsPageEditorComponent {
  private readonly cms = inject(CmsAdminService);
  private readonly media = inject(MediaAdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<CmsPage | null>(null);
  protected readonly dirty = signal(false);
  protected readonly activeTab = signal<'content' | 'seo' | 'settings' | 'preview' | 'history'>('content');
  protected readonly revisions = signal<PageRevision[]>([]);
  protected readonly revisionError = signal('');
  protected readonly revisionLoading = signal(false);
  protected readonly narrowPreview = signal(false);

  protected readonly isEdit = computed(() => !!this.page());

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    slug: [
      '',
      [
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        Validators.maxLength(160),
      ],
    ],
    subtitle: ['', [Validators.maxLength(300)]],
    excerpt: ['', [Validators.maxLength(500)]],
    contentHtml: [''],
    heroImageId: [null as number | null],
    heroImageUrl: [null as string | null],
    template: ['STANDARD'],
    seoTitle: ['', [Validators.maxLength(160)]],
    seoDescription: ['', [Validators.maxLength(320)]],
    ogImageUrl: [''],
    ogImageId: [null as number | null],
    noIndex: [false],
    showInNavigation: [false],
    sortOrder: [0, [Validators.min(0), Validators.max(9999)]],
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.dirty.set(true));

    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.load(Number(id));
      } else {
        this.page.set(null);
        this.dirty.set(false);
      }
    });
  }

  /** Called by the route's CanDeactivate guard. */
  hasUnsavedChanges(): boolean {
    return this.dirty() && !this.saving();
  }

  protected setTab(tab: 'content' | 'seo' | 'settings' | 'preview' | 'history'): void {
    this.activeTab.set(tab);
    if (tab === 'history') this.loadHistory();
  }

  protected save(publish?: boolean): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.activeTab.set('content');
      this.error.set('Please complete the required fields before saving.');
      return;
    }

    this.error.set(null);
    this.saving.set(true);
    const value = this.form.getRawValue();
    const payload: Partial<CmsPage> = {
      title: value.title,
      slug: value.slug,
      subtitle: value.subtitle || null,
      excerpt: value.excerpt || null,
      contentHtml: value.contentHtml || null,
      heroImageId: value.heroImageId,
      heroImageUrl: value.heroImageUrl,
      template: value.template,
      seoTitle: value.seoTitle || null,
      seoDescription: value.seoDescription || null,
      ogImageId: value.ogImageId,
      scheduledPublishAt: this.page()?.scheduledPublishAt ?? null,
      noIndex: value.noIndex,
      showInNavigation: value.showInNavigation,
      sortOrder: value.sortOrder,
    };

    const existing = this.page();
    const request = existing
      ? this.cms.updatePage(existing.id, payload)
      : this.cms.createPage(payload);

    request.subscribe({
      next: (saved) => {
        this.page.set(saved);
        this.dirty.set(false);
        if (publish) {
          this.cms.publishPage(saved.id).subscribe({
            next: (published) => {
              this.saving.set(false);
              this.page.set(published);
              this.toast.success('Page published', 'It is now live on the public site.');
              void this.router.navigate(['/admin/cms/pages']);
            },
            error: (error: ApiError) => {
              this.saving.set(false);
              this.toast.error('Saved as draft, but publishing failed', error.message);
            },
          });
          return;
        }
        this.saving.set(false);
        this.toast.success(existing ? 'Page saved' : 'Page created as a draft');
        if (!existing) {
          void this.router.navigate(['/admin/cms/pages', saved.id], { replaceUrl: true });
        }
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.applyServerErrors(error);
      },
    });
  }

  protected publishAction(action: 'publish' | 'unpublish'): void {
    const page = this.page();
    if (!page) {
      return;
    }
    this.saving.set(true);
    const request =
      action === 'publish' ? this.cms.publishPage(page.id) : this.cms.unpublishPage(page.id);
    request.subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.page.set(updated);
        this.toast.success(action === 'publish' ? 'Page published' : 'Page unpublished');
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Action failed', error.message);
      },
    });
  }

  protected async deletePage(): Promise<void> {
    const page = this.page();
    if (!page) {
      return;
    }
    const confirmed = await this.confirm.ask({
      title: `Delete “${page.title}”?`,
      message:
        'The page is removed from the public site. Revision history is retained in the database.',
      confirmLabel: 'Delete page',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.cms.deletePage(page.id).subscribe({
      next: () => {
        this.toast.success('Page deleted');
        this.dirty.set(false);
        void this.router.navigate(['/admin/cms/pages']);
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  protected loadHistory(): void {
    const page = this.page();
    if (!page) return;
    this.revisionLoading.set(true);
    this.revisionError.set('');
    this.cms.revisions(page.id).subscribe({
      next: revisions => { if (this.page()?.id === page.id) this.revisions.set(revisions); this.revisionLoading.set(false); },
      error: () => { this.revisionError.set('Could not load revision history. Try again.'); this.revisionLoading.set(false); }
    });
  }

  protected async loadRevision(revision: PageRevision): Promise<void> {
    if (!this.store.can('MANAGE_PAGE') || revision.pageId !== this.page()?.id) return;
    if (this.dirty() && !await this.confirm.ask({title: 'Replace unsaved title and content?', message: 'The revision will replace only the title and body in the editor. Nothing is published until you save.', confirmLabel: 'Load revision'})) return;
    this.form.patchValue({title: revision.title, contentHtml: revision.contentHtml ?? ''});
    this.activeTab.set('content');
    this.toast.success('Revision loaded', 'Review the content before saving.');
  }

  protected selectImage(media: {id: number; url: string}, social = false): void {
    if (social) this.form.patchValue({ogImageId: media.id, ogImageUrl: media.url});
    else this.form.patchValue({heroImageId: media.id, heroImageUrl: media.url});
  }

  protected uploadSocialImage(file: File): void {
    this.uploading.set(true);
    this.media.upload(file, {category: 'CMS', altText: this.form.controls.title.value}).subscribe({
      next: media => {this.selectImage(media, true); this.uploading.set(false);},
      error: (error: ApiError) => {this.uploading.set(false); this.toast.error('Upload failed', error.message);}
    });
  }

  protected removeSocialImage(): void { this.form.patchValue({ogImageId: null, ogImageUrl: ''}); }

  protected uploadImage(file: File): void {
    this.uploading.set(true);
    this.media
      .upload(file, { category: 'CMS', altText: this.form.controls.title.value })
      .subscribe({
        next: (media) => {
          this.uploading.set(false);
          this.form.patchValue({ heroImageId: media.id, heroImageUrl: media.url });
          this.toast.success('Image uploaded');
        },
        error: (error: ApiError) => {
          this.uploading.set(false);
          this.toast.error('Upload failed', error.message);
        },
      });
  }

  protected removeImage(): void {
    this.form.patchValue({ heroImageId: null, heroImageUrl: null });
  }

  /** Suggests a slug from the title while the page is new. */
  protected onTitleBlur(): void {
    if (this.isEdit() || this.form.controls.slug.value) {
      return;
    }
    const slug = this.form.controls.title.value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    this.form.patchValue({ slug });
  }

  protected unsavedNote(): string {
    return this.dirty() ? 'Unsaved changes' : 'All changes saved';
  }

  private load(id: number): void {
    this.loading.set(true);
    this.cms
      .page(id)
      .pipe(catchError(() => of(null)))
      .subscribe((page) => {
        this.loading.set(false);
        if (!page) {
          this.toast.error('Page not found', 'It may have been deleted.');
          void this.router.navigate(['/admin/cms/pages']);
          return;
        }
        this.page.set(page);
        this.form.patchValue({
          title: page.title,
          slug: page.slug,
          subtitle: page.subtitle ?? '',
          excerpt: page.excerpt ?? '',
          contentHtml: page.contentHtml ?? '',
          heroImageId: page.heroImageId,
          heroImageUrl: page.heroImageUrl,
          template: page.template,
          seoTitle: page.seoTitle ?? '',
          seoDescription: page.seoDescription ?? '',
          ogImageUrl: page.ogImageUrl ?? '',
          ogImageId: page.ogImageId ?? null,
          noIndex: page.noIndex,
          showInNavigation: page.showInNavigation,
          sortOrder: page.sortOrder,
        });
        // patchValue triggers valueChanges; reset the dirty flag after the form is populated.
        queueMicrotask(() => this.dirty.set(false));
      });
  }

  private applyServerErrors(error: ApiError): void {
    const fieldErrors = error.fieldErrors ?? [];
    for (const detail of fieldErrors) {
      this.form.get(detail.field)?.setErrors({ server: detail.message });
    }
    this.error.set(
      fieldErrors.length
        ? 'Please correct the highlighted fields.'
        : error.message || 'The page could not be saved.',
    );
  }
}
