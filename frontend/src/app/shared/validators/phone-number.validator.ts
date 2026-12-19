import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const PHONE_FORMAT = /^\+?[0-9(][0-9\s().-]*$/;

/** Optional phone format validator; pair with Validators.required when the field is mandatory. */
export function phoneNumberValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) return null;

    const digits = value.replace(/\D/g, '').length;
    if (!PHONE_FORMAT.test(value) || digits < 7 || digits > 15) {
      return {
        phoneFormat: { message: 'Enter a valid phone number with 7 to 15 digits.' },
      };
    }
    return null;
  };
}
