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

  it('assigns distinct, relevant illustrations to the four seeded programmes', () => {
    const slugs = [
      'school-support',
      'after-school-learning',
      'teacher-development',
      'digital-literacy',
    ];
    const selected = slugs.map((slug) => fallbackPhoto(slug).url);

    expect(new Set(selected).size).toBe(4);
    expect(selected[0]).toBe('/images/program-girls.jpg');
    expect(selected[1]).toBe('/images/program-literacy.jpg');
    expect(selected[2]).toBe('/images/program-training.jpg');
    expect(selected[3]).toBe('/images/story-teacher.jpg');
  });
});

describe('campaign illustrations', () => {
  it('uses different illustrations for reading and school-year campaigns', () => {
    expect(fallbackPhoto('build-a-reading-room').url).not.toBe(
      fallbackPhoto('sponsor-a-school-year').url,
    );
  });
});
