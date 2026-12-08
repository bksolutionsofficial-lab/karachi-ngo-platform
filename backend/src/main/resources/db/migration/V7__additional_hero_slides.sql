-- =====================================================================
-- V7 — Two more hero slides, so the homepage headline can rotate.
--
-- The homepage showed one headline, from the single `hero` row V4
-- seeds. The table already allowed more: `section_key` is unique, but
-- `section_type` is not, so `hero`, `hero-2` and `hero-3` are three
-- valid rows of type HERO. Nothing about the schema needed to change;
-- only the public page had to stop reading one key.
--
-- The slides are seeded disabled and with placeholder copy, on the same
-- principle as the rest of V4: an editor decides what the top of the
-- site says, and a slide nobody approved should not appear because a
-- migration ran. Publishing them is one toggle in the admin panel.
--
-- sort_order keeps `hero` first. The public page renders enabled HERO
-- rows in that order, so adding a slide here places it second, not over
-- the existing headline.
-- =====================================================================

INSERT INTO homepage_section
    (section_key, section_type, title, subtitle, body, cta_label, cta_url,
     secondary_cta_label, secondary_cta_url, sort_order, enabled)
VALUES
    ('hero-2', 'HERO',
     '[Sample] A classroom within reach',
     'Every child deserves a school',
     'Placeholder slide. Replace this copy and photograph with an approved message before enabling it.',
     'Explore programmes', '/programs',
     'Volunteer with us', '/volunteer',
     11, FALSE),

    ('hero-3', 'HERO',
     '[Sample] Learning that lasts',
     'Support that follows a child through school',
     'Placeholder slide. Replace this copy and photograph with an approved message before enabling it.',
     'Support a campaign', '/campaigns',
     'See our impact', '/impact',
     12, FALSE)

-- Idempotent for a database that somehow already has these keys: the
-- unique constraint on section_key would otherwise abort the migration.
ON CONFLICT (section_key) DO NOTHING;
