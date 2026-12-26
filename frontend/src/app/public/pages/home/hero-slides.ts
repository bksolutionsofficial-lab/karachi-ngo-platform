import { HomepageSection } from '../../../core/models/content.models';
import { PHOTO, PHOTO_ALT } from '../../utils/photo-fallback';

/** Approved image fallbacks for a CMS hero without an uploaded image. */
const HERO_PHOTO_SET = [PHOTO.hero, PHOTO.girls, PHOTO.training];

interface HeroContent {
  eyebrow: string;
  title: string;
  body: string;
  primaryLabel: string;
  primaryUrl: string;
  secondaryLabel: string;
  secondaryUrl: string;
  imageUrl: string;
  imageAlt: string;
}

export interface HeroSlide extends HeroContent {
  id: number;
  fallbackImageUrl: string;
  illustrative: boolean;
}

export function buildHeroSlides(sections: HomepageSection[]): HeroSlide[] {
  const configured = sections
    .filter(
      (section) => section.sectionType === 'HERO' && section.enabled && !!section.title?.trim(),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const slides: HeroSlide[] = configured.length
    ? configured.map((section, index) => {
        const fallbackImage = HERO_PHOTO_SET[index % HERO_PHOTO_SET.length];
        return {
          id: section.id,
          eyebrow: section.subtitle?.trim() || 'Sindh Desert Development Organization',
          title: section.title as string,
          body: section.body?.trim() || '',
          primaryLabel: section.ctaLabel || 'Support our mission',
          primaryUrl: section.ctaUrl || '/donation-information',
          secondaryLabel: section.secondaryCtaLabel || 'Explore our work',
          secondaryUrl: section.secondaryCtaUrl || '/programs',
          imageUrl: section.imageUrl || fallbackImage,
          imageAlt: section.imageUrl ? '' : PHOTO_ALT[fallbackImage],
          fallbackImageUrl: fallbackImage,
          illustrative: !section.imageUrl,
        };
      })
    : [
        {
          id: 0,
          eyebrow: 'Sindh Desert Development Organization',
          title: 'Opening doors to opportunity across Sindh.',
          body: 'Explore our education, skills, inclusion and community development programmes.',
          primaryLabel: 'Support our mission',
          primaryUrl: '/donation-information',
          secondaryLabel: 'Explore our work',
          secondaryUrl: '/programs',
          imageUrl: PHOTO.hero,
          imageAlt: PHOTO_ALT[PHOTO.hero],
          fallbackImageUrl: PHOTO.hero,
          illustrative: true,
        },
      ];

  // A single CMS slide still gets an image carousel. Copy and CTA URLs stay unchanged;
  // the additional shipped illustrations are not presented as real SDDO project photographs.
  if (slides.length === 1) {
    const first = slides[0];
    const extras = HERO_PHOTO_SET.filter((url) => url !== first.imageUrl).slice(0, 2);
    return [
      first,
      ...extras.map((url, i) => ({
        ...first,
        id: -(i + 1),
        imageUrl: url,
        imageAlt: PHOTO_ALT[url],
        fallbackImageUrl: url,
        illustrative: true,
      })),
    ];
  }
  return slides;
}
