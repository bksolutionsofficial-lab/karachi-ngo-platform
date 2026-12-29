import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { SettingItem, SettingsMap } from '../../../core/models/admin.models';
import { ApiError } from '../../../core/models/api.models';
import { SettingsService } from '../../../core/services/settings.service';
import { socialProfileUrl } from '../../../core/services/social-profiles';
import { MediaAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';

const GROUP_META: Record<string, { title: string; description: string; icon: string }> = {
  BRANDING: {
    title: 'Branding',
    description: 'Name, logo, colours and the tagline used across the site and in metadata.',
    icon: '🎨',
  },
  GENERAL: {
    title: 'General',
    description: 'Announcement bar and general site behaviour.',
    icon: 'settings',
  },
  CONTACT: { title: 'Contact', description: 'Address, phone, email and office hours.', icon: '📍' },
  SOCIAL: {
    title: 'Social',
    description: 'Add the official HTTPS profile URLs. Icons appear in the public header and footer. Unfilled links are shown as coming soon.',
    icon: '🔗',
  },
  DONATION: {
    title: 'Donations',
    description: 'Bank transfer details and giving instructions shown on the donate page.',
    icon: 'wallet',
  },
  SEO: {
    title: 'Search & analytics',
    description: 'Default titles, descriptions and analytics.',
    icon: '🔍',
  },
  FOOTER: { title: 'Footer', description: 'About text and copyright line.', icon: 'document' },
  LEGAL: { title: 'Legal', description: 'Registration numbers and legal identifiers.', icon: '⚖️' },
};

const GROUP_ORDER = [
  'BRANDING',
  'GENERAL',
  'CONTACT',
  'SOCIAL',
  'DONATION',
  'SEO',
  'FOOTER',
  'LEGAL',
];

type FieldValidator = ValidatorFn;

/**
 * Validators derived from a setting's declared type.
 *
 * Error values carry their own message because FormFieldComponent renders a custom error's
 * `message` field verbatim — that keeps the copy specific instead of falling back to a generic
 * "This value is not valid."
 */
function validatorsFor(item: SettingItem): FieldValidator[] {
  const validators: FieldValidator[] = [];
  if (item.group === 'SOCIAL' && item.type === 'URL') {
    validators.push((control) => !String(control.value ?? '').trim() || socialProfileUrl(item.key, control.value) ? null : { invalidUrl: { message: 'Enter a complete HTTPS profile URL for this social network, or leave it blank.' } });
  } else if (item.type === 'URL' || item.type === 'IMAGE') {
    validators.push((control) => {
      const value = control.value.trim();
      if (!value) {
        return null;
      }
      return /^(https?:\/\/|\/)/i.test(value)
        ? null
        : ({
            invalidUrl: { message: 'Enter a full https:// URL, or a path beginning with /.' },
          } satisfies ValidationErrors);
    });
  }
  if (item.type === 'EMAIL') {
    validators.push((control) => {
      const value = control.value.trim();
      if (!value) {
        return null;
      }
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
        ? null
        : ({
            invalidEmail: { message: 'Enter a valid email address.' },
          } satisfies ValidationErrors);
    });
  }
  if (item.type === 'COLOR') {
    validators.push((control) => {
      const value = control.value.trim();
      if (!value) {
        return null;
      }
      return /^#[0-9a-f]{6}$/i.test(value)
        ? null
        : ({
            invalidColor: { message: 'Use a six-digit hex colour, for example #1e5f9a.' },
          } satisfies ValidationErrors);
    });
  }
  if (item.type === 'NUMBER') {
    validators.push((control) => {
      const value = control.value.trim();
      if (!value) {
        return null;
      }
      return Number.isFinite(Number(value))
        ? null
        : ({ invalidNumber: { message: 'Enter a number.' } } satisfies ValidationErrors);
    });
  }
  return validators;
}

/**
 * Website settings.
 *
 * The form is generated from the server's setting catalogue — each row declares its own key, type
 * and label, so adding a setting to the database makes it editable here without a frontend change.
 * Only changed keys are submitted, which keeps the audit trail readable.
 *
 * <p>Controls live in a Map rather than a FormGroup: the catalogue is only known at runtime, each
 * control is bound individually with [formControl], and dirtiness is tracked here for the save bar.
 *
 * <p>Security policy values sit in the same table but are edited on their own screen, because they
 * need a different permission and far more caution.
 */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    ButtonComponent,
    FormFieldComponent,
    SkeletonComponent,
    AlertComponent,
    ImageUploadComponent,
  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly media = inject(MediaAdminService);
  private readonly toast = inject(ToastService);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<SettingItem[]>([]);
  protected readonly uploadingKey = signal<string | null>(null);
  protected readonly dirty = signal(false);
  protected readonly canManage = computed(() => this.store.can('MANAGE_SETTINGS'));

  private readonly controls = new Map<string, FormControl<string>>();

  protected readonly groups = computed(() => {
    const buckets = new Map<string, SettingItem[]>();
    for (const item of this.items()) {
      if (item.group === 'SECURITY') {
        continue;
      }
      const bucket = buckets.get(item.group) ?? [];
      bucket.push(item);
      buckets.set(item.group, bucket);
    }
    return [...buckets.entries()]
      .sort((a, b) => GROUP_ORDER.indexOf(a[0]) - GROUP_ORDER.indexOf(b[0]))
      .map(([group, entries]) => ({
        group,
        meta: GROUP_META[group] ?? { title: group, description: '', icon: 'settings' },
        items: entries.slice().sort((a, b) => a.sortOrder - b.sortOrder),
      }));
  });

  constructor() {
    this.load();
  }

  /** Lazily creates the control so the template can bind before the catalogue arrives. */
  protected control(key: string): FormControl<string> {
    let control = this.controls.get(key);
    if (!control) {
      control = new FormControl('', { nonNullable: true });
      control.valueChanges.subscribe(() => this.syncDirty());
      this.controls.set(key, control);
    }
    return control;
  }

  /** Stable uploader callback for one setting key (consumed by app-image-upload). */
  protected uploader(key: string): (file: File) => void {
    return (file: File) => this.uploadImage(key, file);
  }

  protected save(): void {
    const values: SettingsMap = {};
    for (const [key, control] of this.controls) {
      if (control.dirty) {
        values[key] = control.value;
      }
    }
    const invalid = [...this.controls.values()].some((control) => control.invalid);
    if (invalid) {
      for (const control of this.controls.values()) {
        control.markAsTouched();
      }
      this.toast.error('Some settings are invalid', 'Fix the highlighted fields first.');
      return;
    }
    if (Object.keys(values).length === 0) {
      this.toast.info('Nothing to save', 'No settings have been changed.');
      return;
    }
    this.saving.set(true);
    this.settingsService.update(values).subscribe({
      next: (items) => {
        this.saving.set(false);
        this.items.set(items);
        this.buildForm(items);
        this.toast.success('Settings saved', 'The public site reflects the change immediately.');
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Could not save settings', error.message);
      },
    });
  }

  protected reset(): void {
    this.buildForm(this.items());
    this.toast.info('Changes discarded');
  }

  /** Uploads a logo, favicon or social image through the media pipeline and stores its URL. */
  protected uploadImage(key: string, file: File): void {
    this.uploadingKey.set(key);
    this.media.upload(file, { category: 'BRANDING', altText: undefined }).subscribe({
      next: (media) => {
        this.uploadingKey.set(null);
        const control = this.control(key);
        control.setValue(media.url);
        control.markAsDirty();
        this.syncDirty();
        this.toast.success('Image uploaded', 'Save settings to publish it.');
      },
      error: (error: ApiError) => {
        this.uploadingKey.set(null);
        this.toast.error('Upload failed', error.message);
      },
    });
  }

  protected selectImage(key: string, image: {url: string}): void {
    const control = this.control(key);
    control.setValue(image.url);
    control.markAsDirty();
    this.syncDirty();
  }

  protected clearImage(key: string): void {
    const control = this.control(key);
    control.setValue('');
    control.markAsDirty();
    this.syncDirty();
  }

  private load(): void {
    this.loading.set(true);
    this.settingsService
      .all()
      .pipe(catchError(() => of(null)))
      .subscribe((items) => {
        this.loading.set(false);
        if (!items) {
          this.error.set(
            'Settings could not be loaded. Check that your role includes VIEW_SETTINGS.',
          );
          return;
        }
        this.items.set(items);
        this.buildForm(items);
      });
  }

  private buildForm(items: SettingItem[]): void {
    this.controls.clear();
    for (const item of items) {
      if (item.group === 'SECURITY') {
        continue;
      }
      const control = new FormControl(item.value ?? '', {
        nonNullable: true,
        validators: validatorsFor(item),
      });
      control.valueChanges.subscribe(() => this.syncDirty());
      this.controls.set(item.key, control);
    }
    this.syncDirty();
  }

  private syncDirty(): void {
    this.dirty.set([...this.controls.values()].some((control) => control.dirty));
  }
}
