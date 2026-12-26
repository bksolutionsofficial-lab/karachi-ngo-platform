-- Align the shipped SDDO palette while preserving any administrator-customized colours.
UPDATE site_setting
   SET setting_value = '#123D58'
 WHERE setting_key = 'site.color_primary'
   AND lower(setting_value) IN ('#1e5f9a', '#0f5c4e', '#123d58');

UPDATE site_setting
   SET setting_value = '#1769A6'
 WHERE setting_key = 'site.color_secondary'
   AND lower(setting_value) IN ('#66727e', '#c9922a', '#236a92');

UPDATE site_setting
   SET setting_value = '#F4BB55'
 WHERE setting_key = 'site.color_accent'
   AND lower(setting_value) IN ('#193b5a', '#123b36', '#e6aa47');
