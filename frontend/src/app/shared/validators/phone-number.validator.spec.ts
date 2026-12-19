import { FormControl, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { phoneNumberValidator } from './phone-number.validator';

describe('phoneNumberValidator', () => {
  const validator = phoneNumberValidator();

  it('allows an empty optional phone field', () => {
    expect(validator(new FormControl(''))).toBeNull();
  });

  it.each(['+92 300 0000000', '(021) 1234-5678', '0300 0000000'])(
    'accepts a formatted phone number: %s',
    (phone) => expect(validator(new FormControl(phone))).toBeNull(),
  );

  it.each(['++++', '12345', '1234567890123456', 'call me'])(
    'rejects invalid phone data: %s',
    (phone) => {
      expect(validator(new FormControl(phone))).toEqual({
        phoneFormat: { message: 'Enter a valid phone number with 7 to 15 digits.' },
      });
    },
  );

  it('can be combined with required validation for volunteer applications', () => {
    const requiredPhone = new FormControl('', [Validators.required, validator]);
    expect(requiredPhone.hasError('required')).toBe(true);
    expect(requiredPhone.hasError('phoneFormat')).toBe(false);
  });
});
