-- =====================================================================
-- V10 — The success-stories page, corrected in its own migration.
--
-- V9 is frozen at the version the database applied. It contained an
-- INSERT ... ON CONFLICT for the success-stories CMS page, written on
-- the belief that V4 had not seeded that row. V4 had: its ten pages are
-- one multi-row INSERT, and the check that produced the belief read only
-- the first row of each INSERT, so it saw four pages and missed this one.
--
-- The conflict therefore fired, the insert did nothing, and the page kept
-- its '[Sample] Success Stories' title.
--
-- The correction belongs here rather than in V9 for one reason: Flyway
-- records a checksum for every applied migration and refuses to start
-- when a file no longer matches it. Editing V9 after it has run leaves the
-- database holding a history that no longer describes the schema — which
-- is exactly what it did, with
--
--   Migration checksum mismatch for migration version 9
--
-- and a container that restarts instead of serving.
--
-- A new migration is the only correct place for a change to an applied
-- one. It costs a file; editing in place costs the database.
-- =====================================================================

UPDATE cms_page
   SET title = 'Success stories',
       subtitle = 'What change looks like in a classroom',
       excerpt = 'Accounts from partner schools, published once they have been checked with the people in them.',
       content_html = '<h2>How we publish a story</h2><p>A story appears here when three things are true: the school agrees to it, the family agrees to it, and the account is one we can describe accurately without inventing detail.</p><p>That is slower than writing a story ourselves. It is also the only way the section means anything.</p><h2>What is coming</h2><p>Stories from the partner schools in the reading and coaching programmes are being gathered and checked. Until they are, this page stays as it is rather than being filled with accounts nobody has verified.</p>',
       status = 'PUBLISHED',
       seo_title = 'Success stories',
       seo_description = 'How we gather and check the accounts we publish from partner schools.',
       published_at = COALESCE(published_at, now())
 WHERE slug = 'success-stories'
   AND title LIKE '[Sample]%';

-- A database whose V9 was the corrected file — the two commits between the
-- buggy V9 and this one — already has the copy above. The predicate on
-- '[Sample]' makes this a no-op there, which is why it can run on both.
