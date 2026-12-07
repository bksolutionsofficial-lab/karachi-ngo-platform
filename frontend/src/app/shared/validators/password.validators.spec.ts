import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { passwordMatchValidator, strongPasswordValidator } from './password.validators';

/**
 * The client-side policy mirrors the server's. If they drift, users get a rejection they were
 * told was acceptable — so the thresholds are asserted here rather than trusted.
 */
describe('strongPasswordValidator', () => {
  const validate = (value: string) => strongPasswordValidator()(new FormControl(value));

  it('accepts a password that meets every rule', () => {
    expect(validate('Th1s-Is-A-Long-Passw0rd')).toBeNull();
  });

  it('rejects anything shorter than twelve characters', () => {
    expect(validate('Ab1!efghijk')).toMatchObject({
      weakPassword: expect.stringContaining('12 characters'),
    });
  });

  it('requires lower, upper, digit and symbol', () => {
    expect(validate('alllowercase1!')).toMatchObject({
      weakPassword: expect.stringContaining('an uppercase letter'),
    });
    expect(validate('ALLUPPERCASE1!')).toMatchObject({
      weakPassword: expect.stringContaining('a lowercase letter'),
    });
    expect(validate('NoDigitsHere!!')).toMatchObject({
      weakPassword: expect.stringContaining('a number'),
    });
    expect(validate('NoSymbols12345')).toMatchObject({
      weakPassword: expect.stringContaining('a symbol'),
    });
  });

  it('rejects a character repeated four times in a row', () => {
    expect(validate('Baaaa1!cdefgh')).toMatchObject({
      weakPassword: expect.stringContaining('repeated four times'),
    });
  });

  it('tolerates three repeats, which are common in real passphrases', () => {
    expect(validate('Baaa1!cdefghi')).toBeNull();
  });

  it('rejects known-common passwords case-insensitively', () => {
    expect(validate('Password1234')).toMatchObject({
      weakPassword: expect.stringContaining('too common'),
    });
  });

  it('treats empty input as "no opinion" so required-ness is a separate rule', () => {
    expect(validate('')).toBeNull();
  });
});

describe('passwordMatchValidator', () => {
  const build = (password: string, confirm: string) =>
    new FormGroup(
      { password: new FormControl(password), confirmPassword: new FormControl(confirm) },
      { validators: passwordMatchValidator('password', 'confirmPassword') },
    );

  it('passes when the two values match', () => {
    expect(build('Th1s-Is-A-Long-Passw0rd', 'Th1s-Is-A-Long-Passw0rd').errors).toBeNull();
  });

  it('fails when they differ', () => {
    expect(build('Th1s-Is-A-Long-Passw0rd', 'different')).toMatchObject({
      errors: { passwordMismatch: true },
    });
  });

  it('does not complain before the confirmation is filled in', () => {
    expect(build('Th1s-Is-A-Long-Passw0rd', '').errors).toBeNull();
  });
});
