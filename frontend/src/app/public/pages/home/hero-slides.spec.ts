import { describe, expect, it } from 'vitest';
import { HomepageSection } from '../../../core/models/content.models';
import { buildHeroSlides } from './hero-slides';

const row = (id: number, overrides: Partial<HomepageSection> = {}): HomepageSection => ({
  id,
  sectionKey: 'hero-' + id,
  sectionType: 'HERO',
  title: 'Published title',
  subtitle: null,
  body: 'Published description',
  imageId: null,
  imageUrl: null,
  ctaLabel: 'Read more',
  ctaUrl: '/about',
  secondaryCtaLabel: null,
  secondaryCtaUrl: null,
  sortOrder: id,
  enabled: true,
  ...overrides,
});

describe('buildHeroSlides', () => {
  it('rotates three distinct labeled images when no CMS slides are configured', () => {
    const slides = buildHeroSlides([]);
    expect(slides).toHaveLength(3);
    expect(new Set(slides.map((s) => s.imageUrl)).size).toBe(3);
    expect(slides.every((s) => s.illustrative)).toBe(true);
  });
  it('keeps the CMS image, headline and CTA when adding illustration slides', () => {
    const slides = buildHeroSlides([row(1, { imageUrl: '/uploaded.jpg' })]);
    expect(slides).toHaveLength(3);
    expect(slides[0].imageUrl).toBe('/uploaded.jpg');
    expect(slides[0].illustrative).toBe(false);
    expect(slides.every((s) => s.title === 'Published title' && s.primaryUrl === '/about')).toBe(
      true,
    );
    expect(slides.slice(1).every((s) => s.illustrative)).toBe(true);
    expect(new Set(slides.map((s) => s.id)).size).toBe(3);
  });
  it('preserves multiple published slides in order without adding extra images', () => {
    const slides = buildHeroSlides([row(2), row(3, { enabled: false }), row(1)]);
    expect(slides.map((s) => s.id)).toEqual([1, 2]);
  });
});
