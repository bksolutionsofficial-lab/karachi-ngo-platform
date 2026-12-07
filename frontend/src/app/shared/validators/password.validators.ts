import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Password policy, mirroring the backend's `PasswordPolicy` so the user gets immediate feedback
 * instead of a round-trip rejection. The server re-validates and remains authoritative.
 *
 * Policy: minimum 12 characters, at least one lowercase, one uppercase, one digit and one symbol.
 * A modest breach-list of common passwords is rejected too (the server keeps the full list).
 */
const COMMON_PASSWORDS = [
  'password1234',
  'password123!',
  'qwertyuiop12',
  'administrator1',
  'welcome12345',
  'letmein12345',
  'changeme1234',
  'iloveyou1234',
  '123456789012',
  'qwerty123456',
];

export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '');
    if (!value) {
      return null;
    }
    const failures: string[] = [];
    if (value.length < 12) {
      failures.push('at least 12 characters');
    }
    if (!/[a-z]/.test(value)) {
      failures.push('a lowercase letter');
    }
    if (!/[A-Z]/.test(value)) {
      failures.push('an uppercase letter');
    }
    if (!/[0-9]/.test(value)) {
      failures.push('a number');
    }
    if (!/[^A-Za-z0-9]/.test(value)) {
      failures.push('a symbol');
    }
    if (COMMON_PASSWORDS.includes(value.toLowerCase())) {
      return { weakPassword: 'This password is too common. Choose something unique.' };
    }
    if (/(.)\1{3,}/.test(value)) {
      failures.push('no character repeated four times in a row');
    }
    if (failures.length > 0) {
      return { weakPassword: `Include ${failures.join(', ')}.` };
    }
    return null;
  };
}

/** Ensures two controls match (password confirmation). Attach to the form group. */
export function passwordMatchValidator(passwordKey: string, confirmKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get(passwordKey)?.value;
    const confirm = group.get(confirmKey)?.value;
    if (!password || !confirm) {
      return null;
    }
    const errors = password === confirm ? null : { passwordMismatch: true };
    const confirmControl = group.get(confirmKey);
    // Preserve any existing errors on the confirm control while toggling the mismatch flag.
    if (confirmControl) {
      const existing = { ...(confirmControl.errors ?? {}) };
      delete existing['passwordMismatch'];
      confirmControl.setErrors(
        errors ? { ...existing, ...errors } : Object.keys(existing).length ? existing : null,
      );
    }
    return errors;
  };
}
