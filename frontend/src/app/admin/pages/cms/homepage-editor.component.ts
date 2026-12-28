import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { HomepageSection } from '../../../core/models/content.models';
import { CmsAdminService, MediaAdminService } from '../../../core/services/content-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import { ApiError } from '../../../core/models/api.models';
import { ImpactMetricsEditorComponent } from './impact-metrics-editor.component';

/**
 * Homepage section editor.
 *
 * Each section is a row in `homepage_sections`; the public home page renders whichever are enabled.
 * Editors can reorder, retitle, retarget calls-to-action and swap imagery — the layout itself is
 * code (so it stays accessible and fast), but every piece of copy is data.
 */
@Component({
  selector: 'app-homepage-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
    ImageUploadComponent,
    ImpactMetricsEditorComponent,
  ],
  template: `
    <app-page-header
      title="Homepage sections"
      subtitle="Edit public sections, visibility, copy and images. Hero slides always stay at the top."
      eyebrow="Website content"
    >
      <app-button variant="ghost" size="sm" link="/admin/cms/pages">← Pages</app-button>
      @if (store.can('MANAGE_HOMEPAGE')) {
        <app-button size="sm" [loading]="addingSlide()" (pressed)="addSlide()">
          Add a hero slide
        </app-button>
      }
    </app-page-header>

    @if (heroCount() < 2 && !loading()) {
      <app-alert tone="info" title="The hero shows one slide">
        Add a second slide to make the headline rotate. The public page shows every visible HERO
        section, in this order, one at a time.
      </app-alert>
    }

    <details class="impact-editor"><summary>Impact statistics — manage verified figures</summary><app-impact-metrics-editor /></details>

    @if (error()) {
      <app-alert tone="danger" title="Sections could not be loaded">{{ error() }}</app-alert>
    }

    @if (loading()) {
      <div class="stack">
        <app-skeleton height="16rem" radius="var(--radius-card)" />
        <app-skeleton height="16rem" radius="var(--radius-card)" />
      </div>
    } @else {
      <div class="stack">
        @for (section of sections(); track section.id; let index = $index) {
          <article class="section-card" [class.section-card--off]="!section.enabled">
            <header class="section-card__head">
              <div class="section-card__identity">
                <span class="section-card__key">{{ section.title || section.sectionKey }}</span>
                <span class="section-card__type">{{ section.sectionType }}</span>
              </div>
              <div class="section-card__controls">
                <app-button size="sm" variant="outline" (pressed)="expanded.set(expanded() === section.id ? null : section.id)">{{ expanded() === section.id ? "Close" : "Edit" }}</app-button>
                <label class="switch">
                  <input
                    type="checkbox"
                    [checked]="section.enabled" [disabled]="!store.can('MANAGE_HOMEPAGE') || saving() !== null"
                    (change)="toggleEnabled(section, $event)"
                  />
                  <span>{{ section.enabled ? 'Visible' : 'Hidden' }}</span>
                </label>
                <button
                  type="button"
                  class="move"
                  [disabled]="index === 0 || !store.can('MANAGE_HOMEPAGE') || saving() !== null"
                  (click)="move(index, -1)"
                  aria-label="Move section up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="move"
                  [disabled]="index === sections().length - 1 || !store.can('MANAGE_HOMEPAGE') || saving() !== null"
                  (click)="move(index, 1)"
                  aria-label="Move section down"
                >
                  ↓
                </button>
                @if (section.sectionType === 'HERO' && heroCount() > 1) {
                  <button
                    type="button"
                    class="remove"
                    (click)="removeSlide(section)"
                    [attr.aria-label]="'Delete slide ' + section.sectionKey"
                  >
                    Delete
                  </button>
                }
              </div>
            </header>

            @if (expanded() === section.id) {
            @if (forms[section.id]; as form) {
              <form [formGroup]="form" (ngSubmit)="save(section)" class="section-form">
                <div class="row">
                  <app-form-field label="Heading" [inputId]="'sec-title-' + section.id">
                    <input [id]="'sec-title-' + section.id" type="text" formControlName="title" />
                  </app-form-field>
                  <app-form-field label="Subtitle / small label" [inputId]="'sec-sub-' + section.id">
                    <input [id]="'sec-sub-' + section.id" type="text" formControlName="subtitle" />
                  </app-form-field>
                </div>

                <app-form-field
                  label="Body copy"
                  [inputId]="'sec-body-' + section.id"
                  hint="Plain text. Rich formatting belongs on CMS pages."
                >
                  <textarea
                    [id]="'sec-body-' + section.id"
                    formControlName="body"
                    rows="3"
                  ></textarea>
                </app-form-field>

                <div class="row row--three">
                  <app-form-field label="Primary button label" [inputId]="'sec-cta-' + section.id">
                    <input [id]="'sec-cta-' + section.id" type="text" formControlName="ctaLabel" />
                  </app-form-field>
                  <app-form-field label="Primary button URL" [inputId]="'sec-ctaurl-' + section.id">
                    <input
                      [id]="'sec-ctaurl-' + section.id"
                      type="text"
                      formControlName="ctaUrl"
                      placeholder="/donation-information"
                    />
                  </app-form-field>
                  <app-form-field label="Secondary button label" [inputId]="'sec-cta2-label-' + section.id"><input [id]="'sec-cta2-label-' + section.id" formControlName="secondaryCtaLabel" /></app-form-field>
                  <app-form-field label="Secondary URL" [inputId]="'sec-cta2-' + section.id">
                    <input
                      [id]="'sec-cta2-' + section.id"
                      type="text"
                      formControlName="secondaryCtaUrl"
                    />
                  </app-form-field>
                </div>

                @if (section.sectionType === 'HERO' || section.sectionKey === 'story') {
                  <app-image-upload
                    label="Section image"
                    [upload]="uploader(section)" [allowLibrary]="true" (librarySelected)="attachImage(section, $event.id)" (removed)="attachImage(section, null)"
                    [currentUrl]="section.imageUrl"
                  />
                }

                <app-button type="submit" size="sm" [disabled]="!store.can('MANAGE_HOMEPAGE')" [loading]="saving() === section.id"
                  >Save section</app-button
                >
              </form>
            }
            }
          </article>
        }
      </div>
    }
  `,
  styles: [
    `
      .impact-editor { margin-bottom: var(--space-4); border: 1px solid var(--border-subtle); border-radius: var(--radius-card); background: var(--surface-raised); }
      .impact-editor summary { cursor: pointer; padding: var(--space-4); font-weight: 650; }
      .stack {
        display: grid;
        gap: var(--space-4);
      }
      .section-card {
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .section-card--off {
        opacity: 0.66;
        background: var(--surface-muted);
      }
      .section-card__head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        margin-bottom: 0;
        padding-bottom: var(--space-2);
      }
      .section-card__identity {
        display: flex;
        align-items: center;
        gap: var(--space-2);
      }
      .section-card__key {
        font-family: var(--font-body);
        font-size: 0.95rem;
        font-weight: 700;
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
        padding: 0.15rem 0.45rem;
        border-radius: var(--radius-sm);
      }
      .section-card__type {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--text-faint);
      }
      .section-card__controls {
        display: flex;
        align-items: center;
        gap: var(--space-2);
      }
      .switch {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--text-body);
        cursor: pointer;
      }
      .switch input {
        accent-color: var(--brand-primary);
      }
      .move {
        width: 1.9rem;
        height: 1.9rem;
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-sm);
        background: var(--surface-raised);
        cursor: pointer;
        color: var(--text-body);
      }
      .move:hover:not(:disabled) {
        border-color: var(--brand-primary);
        color: var(--brand-primary);
      }
      .remove {
        padding: 0 0.7rem;
        height: 1.9rem;
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-sm);
        background: var(--surface-raised);
        color: var(--danger-text-on-soft);
        font-size: var(--text-xs);
        font-weight: 600;
        cursor: pointer;
      }
      .remove:hover {
        border-color: var(--danger);
        background: var(--danger-soft);
      }
      .remove:focus-visible {
        outline: none;
        box-shadow: var(--focus-ring);
      }
      .move:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--space-4);
      }
      .row--three {
        grid-template-columns: 1fr 1fr 1fr;
      }
      @media (max-width: 760px) {
        .row,
        .row--three {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class HomepageEditorComponent {
  private readonly cms = inject(CmsAdminService);
  private readonly media = inject(MediaAdminService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly confirm = inject(ConfirmService);
  protected readonly store = inject(AuthStore);

  protected readonly addingSlide = signal(false);

  /** How many HERO rows exist. The hero must keep at least one, and the hint depends on it. */
  protected readonly heroCount = computed(
    () => this.sections().filter((section) => section.sectionType === 'HERO').length,
  );

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly sections = signal<HomepageSection[]>([]);
  protected readonly saving = signal<number | null>(null);
  protected readonly expanded = signal<number | null>(null);
  protected forms: Record<number, FormGroup> = {};

  constructor() {
    this.load();
  }

  protected async toggleEnabled(section: HomepageSection, event: Event): Promise<void> {
    const enabled = (event.target as HTMLInputElement).checked;
    this.cms.updateSection(section.id, { ...section, enabled }).subscribe({
      next: (updated) => {
        this.sections.update((sections) =>
          sections.map((entry) => (entry.id === updated.id ? updated : entry)),
        );
        this.toast.success(enabled ? 'Section shown' : 'Section hidden');
      },
      error: (error: ApiError) => { (event.target as HTMLInputElement).checked = section.enabled; this.toast.error('Could not update the section', error.message); },
    });
  }

  protected move(index: number, delta: number): void {
    const list = [...this.sections()];
    const target = index + delta;
    if (target < 0 || target >= list.length) {
      return;
    }
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    this.saving.set(moved.id);
    forkJoin(list.map((section, position) => this.cms.updateSection(section.id, {...section, sortOrder: position * 10}))).subscribe({
      next: updated => { this.sections.set(updated); this.saving.set(null); this.toast.success('Order saved'); },
      error: (error: ApiError) => { this.saving.set(null); this.toast.error('Reorder failed', error.message); this.load(); },
    });
  }

  protected save(section: HomepageSection): void {
    const form = this.forms[section.id];
    if (!form || form.invalid) {
      return;
    }
    this.saving.set(section.id);
    const value = form.getRawValue();
    this.cms
      .updateSection(section.id, {
        ...section,
        title: value.title || null,
        subtitle: value.subtitle || null,
        body: value.body || null,
        ctaLabel: value.ctaLabel || null,
        ctaUrl: value.ctaUrl || null,
        secondaryCtaLabel: value.secondaryCtaLabel || null,
        secondaryCtaUrl: value.secondaryCtaUrl || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(null);
          this.sections.update((sections) =>
            sections.map((entry) => (entry.id === updated.id ? updated : entry)),
          );
          this.toast.success('Section saved');
        },
        error: (error: ApiError) => {
          this.saving.set(null);
          this.toast.error('Save failed', error.message);
        },
      });
  }

  protected attachImage(section: HomepageSection, imageId: number | null): void {
    if (!this.store.can('MANAGE_HOMEPAGE')) return;
    const latest = this.sections().find(entry=>entry.id === section.id) ?? section;
    this.cms.updateSection(section.id, {...latest, imageId}).subscribe({
      next: updated => {
        this.sections.update(sections=>sections.map(entry=>entry.id===updated.id ? updated : entry));
        this.toast.success(imageId ? 'Image updated' : 'Image removed');
      },
      error: (error: ApiError) => this.toast.error('Could not update image', error.message)
    });
  }

  protected uploader(section: HomepageSection): (file: File) => void {
    return (file: File) => {
      this.media.upload(file, { category: 'HOMEPAGE', altText: section.title ?? '' }).subscribe({
        next: (media) => {
          this.attachImage(section, media.id);
        },
        error: (error: ApiError) => this.toast.error('Upload failed', error.message),
      });
    };
  }

  /**
   * Add a hero slide.
   *
   * The new slide starts hidden, with no copy and no photograph. Creating it visible would
   * put an empty headline at the top of the live site the moment an editor clicked once;
   * starting hidden means the sequence is "add, write, upload, then show" and nothing is
   * published by accident. sortOrder places it after every existing hero.
   */
  protected addSlide(): void {
    this.addingSlide.set(true);
    const lastHeroOrder = this.sections()
      .filter((section) => section.sectionType === 'HERO')
      .reduce((max, section) => Math.max(max, section.sortOrder), 0);

    this.cms
      .createSection({
        sectionType: 'HERO',
        sectionKey: 'hero',
        title: '',
        subtitle: '',
        body: '',
        sortOrder: lastHeroOrder + 1,
        enabled: false,
      } as Partial<HomepageSection>)
      .subscribe({
        next: () => {
          this.addingSlide.set(false);
          this.toast.success('Slide added — it is hidden until you show it');
          this.load();
        },
        error: (error: ApiError) => {
          this.addingSlide.set(false);
          this.toast.error('Could not add the slide', error.message);
        },
      });
  }

  /**
   * Delete a hero slide.
   *
   * The button is hidden when it is the only slide, and the server refuses as well — a UI
   * rule is not a guarantee when the API can be called directly.
   */
  protected async removeSlide(section: HomepageSection): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this slide?',
      message: 'The slide is removed from the homepage. The rest of the hero is unchanged.',
      confirmLabel: 'Delete slide',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.cms.deleteSection(section.id).subscribe({
      next: () => {
        this.toast.success('Slide deleted');
        this.load();
      },
      error: (error: ApiError) => this.toast.error('Could not delete the slide', error.message),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.cms
      .homepage()
      .pipe(catchError(() => { this.error.set('Sections could not be loaded. Try refreshing.'); return of([] as HomepageSection[]); }))
      .subscribe((sections) => {
        this.loading.set(false);
        this.sections.set(sections);
        for (const section of sections) {
          this.forms[section.id] = this.fb.nonNullable.group({
            title: [section.title ?? ''],
            subtitle: [section.subtitle ?? ''],
            body: [section.body ?? ''],
            ctaLabel: [section.ctaLabel ?? ''],
            ctaUrl: [section.ctaUrl ?? ''],
            secondaryCtaLabel: [section.secondaryCtaLabel ?? ''],
            secondaryCtaUrl: [section.secondaryCtaUrl ?? ''],
          });
        }
      });
  }
}
