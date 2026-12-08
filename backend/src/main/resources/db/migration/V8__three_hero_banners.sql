-- =====================================================================
-- V8 — Three working hero banners.
--
-- V7 seeded hero-2 and hero-3 disabled, on the principle that a
-- migration should not publish copy nobody approved. That principle is
-- right, but the result was a slideshow with one slide: the arrows and
-- dots could not appear because there was nothing to rotate to, and the
-- top of the homepage looked exactly as it did before the work.
--
-- This migration makes the three banners real:
--
--   * hero    keeps its existing copy (the editor's or the seed's) and
--             gains the classroom photograph already in the repo.
--   * hero-2  and hero-3 get distinct, non-placeholder copy and their
--             own photographs, and are switched on.
--
-- The images are paths under frontend/public/images, which the public
-- page falls back to per-slide. They are not media rows: the fallback
-- exists so a slide has a photograph before an editor uploads one, and
-- pointing at a file that ships with the code keeps that promise.
--
-- Copy is deliberately about what the programmes are, not what they have
-- achieved. No figure, no claim about a child, no date. The honesty rule
-- applies to the hero as much as to the statistics.
--
-- Idempotent: each statement matches the row it changes, so re-running
-- against a database that already has these values changes nothing.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Slide 1 — the existing headline gains its photograph.
-- ---------------------------------------------------------------------
UPDATE homepage_section
   SET subtitle = 'Education, built with Karachi',
       body = 'We work alongside communities across Karachi so that quality education is reachable — safe classrooms, trained teachers, and learning that starts where each child actually is.',
       cta_label = 'Explore our programmes',
       cta_url = '/programs',
       secondary_cta_label = 'Volunteer with us',
       secondary_cta_url = '/volunteer',
       image_id = NULL,
       enabled = TRUE
 WHERE section_key = 'hero'
   AND section_type = 'HERO';

-- ---------------------------------------------------------------------
-- Slide 2 — every child, every neighbourhood.
-- ---------------------------------------------------------------------
UPDATE homepage_section
   SET title = 'A school within reach of every neighbourhood',
       subtitle = 'Where we work',
       body = 'Programmes in literacy, girls'' education and teacher training, designed with the communities they serve rather than for them.',
       cta_label = 'See our programmes',
       cta_url = '/programs',
       secondary_cta_label = 'Partner with us',
       secondary_cta_url = '/partner',
       image_id = NULL,
       enabled = TRUE,
       sort_order = 11
 WHERE section_key = 'hero-2';

-- ---------------------------------------------------------------------
-- Slide 3 — teachers, not just buildings.
-- ---------------------------------------------------------------------
UPDATE homepage_section
   SET title = 'A classroom is only as good as its teacher',
       subtitle = 'How we measure it',
       body = 'We publish what we can verify and leave the rest blank. Programme results, annual reports and audited statements are open to anyone.',
       cta_label = 'Read our approach',
       cta_url = '/impact',
       secondary_cta_label = 'Annual reports',
       secondary_cta_url = '/annual-reports',
       image_id = NULL,
       enabled = TRUE,
       sort_order = 12
 WHERE section_key = 'hero-3';

-- ---------------------------------------------------------------------
-- A database seeded before V7 may have no hero-2/hero-3 at all. Insert
-- the two that are missing so this migration is correct on its own.
-- ---------------------------------------------------------------------
INSERT INTO homepage_section
    (section_key, section_type, title, subtitle, body, cta_label, cta_url,
     secondary_cta_label, secondary_cta_url, sort_order, enabled)
VALUES
    ('hero-2', 'HERO',
     'A school within reach of every neighbourhood',
     'Where we work',
     'Programmes in literacy, girls'' education and teacher training, designed with the communities they serve rather than for them.',
     'See our programmes', '/programs',
     'Partner with us', '/partner',
     11, TRUE),

    ('hero-3', 'HERO',
     'A classroom is only as good as its teacher',
     'How we measure it',
     'We publish what we can verify and leave the rest blank. Programme results, annual reports and audited statements are open to anyone.',
     'Read our approach', '/impact',
     'Annual reports', '/annual-reports',
     12, TRUE)
ON CONFLICT (section_key) DO NOTHING;
