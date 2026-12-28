import { environment } from '../../../../environments/environment';
import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {} from '@angular/common';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SeoService } from '../../../core/services/seo.service';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { CaptchaComponent } from '../../../shared/components/captcha/captcha.component';
import { ApiError } from '../../../core/models/api.models';
import { phoneNumberValidator } from '../../../shared/validators/phone-number.validator';

/**
 * Contact page.
 *
 * Submits to the public inquiries endpoint, which independently validates every field and verifies
 * the CAPTCHA token server-side. On success the form resets and the confirmation is announced; on
 * failure, server field errors are mapped back onto the controls so the user can see which field
 * needs attention.
 */
@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeroComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    CaptchaComponent,
  ],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  private readonly content = inject(PublicContentService);
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);
  private readonly fb = inject(FormBuilder);

  protected readonly settings = this.settingsService.settings;
  protected readonly submitting = signal(false);
  protected readonly succeeded = signal(false);
  protected readonly failure = signal<string | null>(null);
  private readonly captcha = viewChild(CaptchaComponent);
  protected readonly captchaToken = signal<string | null>(null);
  protected readonly reference = signal<string | null>(null);

  protected readonly hasAddress = computed(
    () =>
      this.settings().addressLines.length > 0 ||
      !!this.settings().city ||
      !!this.settings().country,
  );

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    phone: ['', [Validators.maxLength(40), phoneNumberValidator()]],
    organization: ['', [Validators.maxLength(160)]],
    subject: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(200)]],
    message: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(4000)]],
  });

  constructor() {
    this.seo.apply({
      title: 'Contact us',
      description:
        'Contact our team about programmes, partnerships, volunteering, donations or complaints.',
      path: '/contact',
    });
  }

  submit(): void {
    if (this.submitting()) return;
    this.failure.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.focusFirstInvalid();
      return;
    }

    if (environment.captchaSiteKey && !this.captchaToken()) { this.failure.set("Complete the security verification before continuing."); return; }
    const value = this.form.getRawValue();
    if (/[\d]{13,19}/.test(value.message.replace(/[\s-]/g, ''))) {
      this.failure.set(
        'It looks like you may have included card details. Please remove them — we never ask for card information.',
      );
      return;
    }

    this.submitting.set(true);
    this.content
      .submitContact({ ...value, inquiryType: 'CONTACT', captchaToken: this.captchaToken() ?? '' })
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.succeeded.set(true);
          this.reference.set(null);
          this.form.reset();
          this.captchaToken.set(null);
          this.announce();
          void response;
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.captcha()?.reset();
          this.applyServerErrors(error);
        },
      });
  }

  onCaptchaToken(token: string | null): void {
    this.captchaToken.set(token);
  }

  private applyServerErrors(error: ApiError): void {
    const fieldErrors = error.fieldErrors ?? [];
    for (const detail of fieldErrors) {
      const control = this.form.get(detail.field);
      if (control) {
        control.setErrors({ server: detail.message });
      }
    }
    this.failure.set(
      fieldErrors.length
        ? 'Please correct the highlighted fields and submit again.'
        : error.message || 'Your message could not be sent. Please try again.',
    );
    this.focusFirstInvalid();
  }

  private focusFirstInvalid(): void {
    setTimeout(() => {
      const invalid = document.querySelector<HTMLElement>(
        '.field--invalid input, .field--invalid textarea',
      );
      invalid?.focus();
    });
  }

  private announce(): void {
    setTimeout(() => {
      document.getElementById('contact-success')?.focus();
    });
  }
}
