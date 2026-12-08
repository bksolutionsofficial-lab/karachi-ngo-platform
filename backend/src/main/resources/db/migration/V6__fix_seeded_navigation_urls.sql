-- =====================================================================
-- V6 — Correct four seeded URLs that pointed at routes which do not exist.
--
-- V4 seeded navigation and homepage CTAs with paths that were never
-- routed. Each one landed on the 404 page, and the problem is invisible
-- in a browser because the SPA returns 200 for every URL: the dev server
-- serves index.html and Angular renders the not-found component, so an
-- HTTP status check reports success for a dead link.
--
-- The paths are data, not code, so this is a data migration rather than a
-- route change.
--
-- V4 is deliberately NOT edited, even though editing it would be the obvious
-- fix for a fresh install. `spring.flyway.validate-on-migrate` is true, so
-- Flyway compares the checksum of every applied migration against the file on
-- disk. Changing V4 by even one byte makes every existing database fail at
-- startup with a checksum mismatch — a link fix would become a deploy that
-- cannot boot. V6 therefore runs for everyone: for an existing database it
-- corrects the rows, and for a fresh one it corrects what V4 just inserted.
--
--   /our-impact        -> /impact            (the route is `impact`)
--   /reports           -> /annual-reports    (the route is `annual-reports`)
--   /become-a-partner  -> /partner           (the route is `partner`)
--   /legal/privacy-policy -> /privacy-policy
--   /legal/terms-and-conditions -> /terms-and-conditions
--
-- The two legal paths also gained a `/legal/:slug` route in the frontend,
-- so the old values keep working for anyone who bookmarked one. The seed
-- should still name the canonical URL: an editor reading the navigation
-- table should see the address the route actually declares.
--
-- This migration is idempotent: it matches on the old value, so running it
-- against a database that has no such row changes nothing.
-- =====================================================================

UPDATE homepage_section
   SET primary_cta_url = '/impact'
 WHERE primary_cta_url = '/our-impact';

UPDATE homepage_section
   SET secondary_cta_url = '/annual-reports'
 WHERE secondary_cta_url = '/reports';

UPDATE homepage_section
   SET secondary_cta_url = '/partner'
 WHERE secondary_cta_url = '/become-a-partner';

UPDATE navigation_item
   SET url = '/privacy-policy'
 WHERE url = '/legal/privacy-policy';

UPDATE navigation_item
   SET url = '/terms-and-conditions'
 WHERE url = '/legal/terms-and-conditions';
