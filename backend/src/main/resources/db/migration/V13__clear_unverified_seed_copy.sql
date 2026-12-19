-- Remove V4's clearly marked placeholder copy from public settings without
-- overwriting any values an operator has since authored in the CMS.
-- The tagline/description imply an education mission that has not been verified;
-- empty values intentionally render no public copy until the owner supplies it.
UPDATE site_setting
   SET setting_value = ''
 WHERE setting_key = 'footer.about'
   AND setting_value = 'This platform is configured for a Karachi-based education NGO. Branding and contact details are placeholders managed from the admin panel.';

UPDATE site_setting
   SET setting_value = ''
 WHERE setting_key = 'site.tagline'
   AND setting_value = 'Opening doors to learning for every child';

UPDATE site_setting
   SET setting_value = ''
 WHERE setting_key = 'site.description'
   AND setting_value = 'A configurable education NGO platform for Karachi. Replace this description from the admin panel before launch.';

UPDATE site_setting
   SET setting_value = ''
 WHERE setting_key = 'seo.default_description'
   AND setting_value IN (
     'Education NGO platform. Replace this with the organisation summary.',
     'A configurable education NGO platform for Karachi. Replace this description from the admin panel before launch.'
   );
