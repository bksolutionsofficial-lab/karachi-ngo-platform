-- Apply the requested blue and ash-grey palette to the live white-label settings.
-- CSS defaults alone are not enough: ThemeService applies these public settings at
-- runtime, so existing databases need a forward-only migration too.
UPDATE site_setting
   SET setting_value = '#1E5F9A'
 WHERE setting_key = 'site.color_primary';

UPDATE site_setting
   SET setting_value = '#66727E'
 WHERE setting_key = 'site.color_secondary';

UPDATE site_setting
   SET setting_value = '#193B5A'
 WHERE setting_key = 'site.color_accent';
