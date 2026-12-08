-- ---------------------------------------------------------------------
-- Set the organisation's registered name.
--
-- V4 seeded site.name empty on purpose: the platform is white-label and must not assert
-- a name the operator never supplied (ADR-012). The operator has now supplied it, so this
-- migration fills it in.
--
-- Scope is deliberately narrow. Only the two name fields and the logo URL are set:
--
--   * The tagline and description still hold V4's placeholder copy, which describes an
--     education charity. They are the operator's words to write, not a migration's — a
--     database that invents a mission statement is worse than one that shows a placeholder.
--     Both are editable at Admin > Settings.
--
--   * The brand colours are NOT changed here. The blue and slate belong to the crest; the
--     public site's teal/cream/gold palette is a separate decision and the two coexist.
--     Changing site.color_primary would repaint every button and link on the site.
--
-- V4 and V9 are already applied and checksummed. Flyway refuses to edit an applied
-- migration, which is why this arrives as V11 rather than as an edit to the seed.
-- ---------------------------------------------------------------------

UPDATE site_setting
   SET setting_value = 'Sindh Desert Development Organization'
 WHERE setting_key = 'site.name';

UPDATE site_setting
   SET setting_value = 'SDDO'
 WHERE setting_key = 'site.short_name';

-- Point the logo setting at the crest so the admin panel shows the same mark the header
-- draws, and so an operator uploading a replacement knows which file it replaces.
UPDATE site_setting
   SET setting_value = 'brand/badge.svg'
 WHERE setting_key = 'site.logo_url';

UPDATE site_setting
   SET setting_value = 'favicon.svg'
 WHERE setting_key = 'site.favicon_url';
