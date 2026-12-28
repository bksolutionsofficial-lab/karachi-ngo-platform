/**
 * Photographs that ship with the site.
 *
 * The same six files the homepage uses, so a visitor moving from the homepage to the
 * programmes index sees one visual language rather than two. They are checked in under
 * `public/images/`, so they are part of the build and cannot 404.
 *
 * These are decorative. The anti-fabrication rule is about facts — a number, a date, a claim
 * about a child. A photograph of children in a classroom is not a claim that those particular
 * children are in our programme, any more than a grey rectangle is an honest statement that we
 * own no photographs. Every one is replaced the moment an editor uploads their own.
 */
export const PHOTO = {
  hero: '/images/hero-classroom.jpg',
  literacy: '/images/program-literacy.jpg',
  girls: '/images/program-girls.jpg',
  training: '/images/program-training.jpg',
  teacher: '/images/story-teacher.jpg',
  community: '/images/story-community.jpg',
} as const;

const FALLBACKS: readonly string[] = [
  PHOTO.literacy,
  PHOTO.girls,
  PHOTO.training,
  PHOTO.teacher,
  PHOTO.community,
  PHOTO.hero,
];

/* Distinct, relevant educational illustrations for the seeded programme slugs. */
const ITEM_PHOTOS: Readonly<Record<string, string>> = {
  'school-support': PHOTO.girls,
  'inclusive-education-and-school-management': PHOTO.teacher,
  'non-formal-education-and-accelerated-learning': PHOTO.community,
  'after-school-learning': PHOTO.literacy,
  'teacher-development': PHOTO.training,
  'digital-literacy': PHOTO.teacher,
  'aaltp-umerkot-kunri': PHOTO.training,
  'arb-school-system-karachi': PHOTO.hero,
  'build-a-reading-room': PHOTO.literacy,
  'sponsor-a-school-year': PHOTO.girls,
  'sddo-education': PHOTO.hero,
  'sddo-skills': PHOTO.training,
  'sddo-inclusion': PHOTO.girls,
  'sddo-community': PHOTO.community,
};

export const PHOTO_ALT: Record<string, string> = {
  [PHOTO.hero]: 'A classroom of students working together at their desks',
  [PHOTO.literacy]: 'Children reading together from a shared book',
  [PHOTO.girls]: 'Students in uniform standing together outside their school',
  [PHOTO.training]: 'A teacher leading a training session with colleagues',
  [PHOTO.teacher]: 'A teacher working with students at the front of a classroom',
  [PHOTO.community]: 'Families and neighbours gathered in a community courtyard',
};

/**
 * A decorative photograph for a card whose editor has not uploaded one.
 *
 * Hashed from the slug rather than taken from list position, so a card keeps the same
 * photograph for its lifetime. Indexing by position would mean every card visibly changes
 * picture whenever another is added or removed above it — a reshuffle the reader cannot
 * explain and the editor did not ask for.
 */
export function fallbackPhoto(seed: string): { url: string; alt: string } {
  const assigned = ITEM_PHOTOS[seed];
  if (assigned) return { url: assigned, alt: PHOTO_ALT[assigned] ?? '' };

  let hash = 7;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  const url = FALLBACKS[hash % FALLBACKS.length];
  return { url, alt: PHOTO_ALT[url] ?? '' };
}

/**
 * The photograph a listing card should show: the editor's if there is one, otherwise a
 * shipped fallback.
 *
 * A function rather than duplicated per page, because the programmes index and the homepage
 * programme strip must choose the same photograph for the same programme. Two copies of this
 * rule would drift, and the drift would be visible: the same programme wearing two faces.
 */
export function withPhoto(
  item: { slug: string; coverImageUrl?: string | null },
  altOverride?: string | null,
): {
  imageUrl: string;
  imageAlt: string;
  fallbackImageUrl: string;
  fallbackImageAlt: string;
  illustrative: boolean;
} {
  const photo = fallbackPhoto(item.slug);
  return {
    imageUrl: item.coverImageUrl || photo.url,
    imageAlt: item.coverImageUrl ? (altOverride ?? '') : photo.alt,
    fallbackImageUrl: photo.url,
    fallbackImageAlt: photo.alt,
    illustrative: !item.coverImageUrl,
  };
}

/**
 * A photograph for a hero or listing that has no single item to seed from.
 *
 * Used where the thing on screen is the page itself rather than a record: a listing hero, a
 * CTA band. `index` keeps neighbouring bands from repeating.
 */
export function photoAt(index: number): { imageUrl: string; imageAlt: string } {
  const url = FALLBACKS[index % FALLBACKS.length];
  return { imageUrl: url, imageAlt: PHOTO_ALT[url] ?? '' };
}
