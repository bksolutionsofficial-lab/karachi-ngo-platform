import { environment } from '../../../../environments/environment';
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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

const INTEREST_AREAS = [
  'Teaching & tutoring',
  'Reading support',
  'Sports & activities',
  'Mentoring',
  'Administration',
  'Fundraising',
  'Communications & design',
  'Monitoring & evaluation',
] as const;

const AVAILABILITY = [
  'Weekday mornings',
  'Weekday afternoons',
  'Weekends',
  'Remote / flexible',
] as const;

/**
 * Volunteer application.
 *
 * The form gathers only what the volunteer team needs to make a placement decision. Motivation has
 * a minimum length because the backend rejects one-word applications; the required marker and hint
 * are honest about that rather than letting the user discover it on submit.
 */
@Component({
  selector: 'app-volunteer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeroComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    CaptchaComponent,
  ],
  templateUrl: './volunteer.component.html',
  styleUrl: './volunteer.component.scss',
})
export class VolunteerComponent {
  private readonly content = inject(PublicContentService);
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);
  private readonly fb = inject(FormBuilder);

  protected readonly settings = this.settingsService.settings;
  protected readonly interests = INTEREST_AREAS;
  protected readonly availabilityOptions = AVAILABILITY;

  protected readonly submitting = signal(false);
  protected readonly succeeded = signal(false);
  protected readonly failure = signal<string | null>(null);
  private readonly captcha = viewChild(CaptchaComponent);
  protected readonly captchaToken = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    phone: ['', [Validators.required, Validators.maxLength(40), phoneNumberValidator()]],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    occupation: ['', [Validators.maxLength(120)]],
    availability: ['', [Validators.required]],
    areaOfInterest: ['', [Validators.required]],
    skills: ['', [Validators.maxLength(500)]],
    motivation: ['', [Validators.required, Validators.minLength(50), Validators.maxLength(2000)]],
    consent: [false, [Validators.requiredTrue]],
  });

  constructor() {
    this.seo.apply({
      title: 'Volunteer with us',
      description:
        'Join our volunteer network — tutoring, reading support, sports coaching and professional skills. Applications reviewed within five working days.',
      path: '/volunteer',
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
    const { consent, ...payload } = value;
    void consent;

    this.submitting.set(true);
    this.content
      .submitVolunteer({ ...payload, captchaToken: this.captchaToken() ?? '' })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.succeeded.set(true);
          this.form.reset({ consent: false });
          this.captchaToken.set(null);
          setTimeout(() => document.getElementById('volunteer-success')?.focus(), 0);
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.captcha()?.reset();
          const fieldErrors = error.fieldErrors ?? [];
          for (const detail of fieldErrors) {
            this.form.get(detail.field)?.setErrors({ server: detail.message });
          }
          this.failure.set(
            fieldErrors.length
              ? 'Please correct the highlighted fields and submit again.'
              : error.message || 'Your application could not be sent. Please try again.',
          );
          this.focusFirstInvalid();
        },
      });
  }

  onCaptchaToken(token: string | null): void {
    this.captchaToken.set(token);
  }

  private focusFirstInvalid(): void {
    setTimeout(() => {
      const invalid = document.querySelector<HTMLElement>(
        '.field--invalid input, .field--invalid textarea, .field--invalid select, #vol-consent[aria-invalid=true]',
      );
      invalid?.focus();
    });
  }
}
