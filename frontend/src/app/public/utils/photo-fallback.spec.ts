import { describe, expect, it } from 'vitest';
import { fallbackPhoto } from './photo-fallback';

describe('fallbackPhoto', () => {
  it('is stable for the same CMS record slug', () => {
    expect(fallbackPhoto('volunteer-orientation')).toEqual(fallbackPhoto('volunteer-orientation'));
  });

  it('keeps the adjacent published homepage news cards visually distinct', () => {
    const currentHomepageNewsSlugs = [
      'volunteer-orientation',
      'sample-programme-update-term-two',
      'sample-volunteer-intake',
    ];
    const selected = currentHomepageNewsSlugs.map((slug) => fallbackPhoto(slug).url);

    expect(new Set(selected).size).toBe(selected.length);
  });
});
