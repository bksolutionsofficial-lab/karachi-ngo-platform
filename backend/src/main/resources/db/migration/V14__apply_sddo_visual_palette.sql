-- Apply the proposed SDDO visual palette only where the previous shipped defaults
-- are still present. Any colour that an administrator customized is left untouched.
UPDATE site_setting
   SET setting_value = '#123D58'
 WHERE setting_key = 'site.color_primary'
   AND lower(setting_value) IN ('#1e5f9a', '#0f5c4e');

UPDATE site_setting
   SET setting_value = '#236A92'
 WHERE setting_key = 'site.color_secondary'
   AND lower(setting_value) IN ('#66727e', '#c9922a');

UPDATE site_setting
   SET setting_value = '#E6AA47'
 WHERE setting_key = 'site.color_accent'
   AND lower(setting_value) IN ('#193b5a', '#123b36');

UPDATE site_setting
   SET description = 'Deep blue primary brand colour for navigation, headings and primary actions.'
 WHERE setting_key = 'site.color_primary';

UPDATE site_setting
   SET description = 'Secondary blue brand colour for supporting links and emphasis.'
 WHERE setting_key = 'site.color_secondary';

UPDATE site_setting
   SET description = 'Warm gold accent for primary calls to action and highlights.'
 WHERE setting_key = 'site.color_accent';
