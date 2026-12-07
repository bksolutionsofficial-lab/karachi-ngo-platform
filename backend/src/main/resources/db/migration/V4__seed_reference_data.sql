-- =====================================================================
-- V4 — Seed data: permissions, system roles, role grants, site settings,
--      navigation, sample CMS content.
--
-- All editorial sample rows are prefixed "[Sample]" and MUST be replaced
-- from the admin panel before public launch. No real client information,
-- registration numbers, financial figures or beneficiary claims are seeded.
-- =====================================================================

INSERT INTO permission (code, name, description, module) VALUES
  ('VIEW_DASHBOARD',          'View dashboard',            'Access the admin dashboard and widgets', 'DASHBOARD'),
  ('VIEW_USER',               'View users',                'List and read staff user accounts', 'USERS'),
  ('MANAGE_USERS',            'Manage users',              'Create, edit, activate, suspend, lock users', 'USERS'),
  ('EXPORT_USERS',            'Export users',              'Export user records to CSV', 'USERS'),
  ('VIEW_USER_AUDIT',         'View user audit',           'Read audit history for a user', 'USERS'),
  ('VIEW_ROLE',               'View roles',                'List and read roles', 'ROLES'),
  ('MANAGE_ROLES',            'Manage roles',              'Create/edit roles and assign roles to users', 'ROLES'),
  ('MANAGE_PERMISSIONS',      'Manage permissions',        'Create or modify permission definitions', 'ROLES'),
  ('VIEW_PAGE',               'View pages',                'Read CMS pages', 'CMS'),
  ('MANAGE_PAGE',             'Manage pages',              'Create and edit CMS pages', 'CMS'),
  ('PUBLISH_PAGE',            'Publish pages',             'Publish or archive CMS pages', 'CMS'),
  ('MANAGE_HOMEPAGE',         'Manage homepage',           'Edit homepage sections', 'CMS'),
  ('MANAGE_NAVIGATION',       'Manage navigation',         'Edit header/footer navigation', 'CMS'),
  ('VIEW_MEDIA',              'View media',                'Browse the media library', 'MEDIA'),
  ('MANAGE_MEDIA',            'Manage media',              'Upload, edit and delete media', 'MEDIA'),
  ('VIEW_PROGRAM',            'View programs',             'Read education programs', 'PROGRAMS'),
  ('MANAGE_PROGRAM',          'Manage programs',           'Create and edit programs', 'PROGRAMS'),
  ('PUBLISH_PROGRAM',         'Publish programs',          'Publish or archive programs', 'PROGRAMS'),
  ('VIEW_PROJECT',            'View projects',             'Read projects', 'PROJECTS'),
  ('MANAGE_PROJECT',          'Manage projects',           'Create and edit projects', 'PROJECTS'),
  ('PUBLISH_PROJECT',         'Publish projects',          'Publish or archive projects', 'PROJECTS'),
  ('VIEW_CAMPAIGN',           'View campaigns',            'Read campaigns', 'CAMPAIGNS'),
  ('MANAGE_CAMPAIGN',         'Manage campaigns',          'Create and edit campaigns', 'CAMPAIGNS'),
  ('PUBLISH_CAMPAIGN',        'Publish campaigns',         'Publish or archive campaigns', 'CAMPAIGNS'),
  ('VIEW_DONATION',           'View donations',            'Read donation records including donor details', 'DONATIONS'),
  ('MANAGE_DONATIONS',        'Manage donations',          'Record and verify donations', 'DONATIONS'),
  ('EXPORT_DONATIONS',        'Export donations',          'Export donation records to CSV', 'DONATIONS'),
  ('VIEW_FINANCIALS',         'View financial reports',    'Access financial summaries and transparency documents', 'DONATIONS'),
  ('VIEW_VOLUNTEER',          'View volunteers',           'Read volunteer applications and records', 'VOLUNTEERS'),
  ('MANAGE_VOLUNTEERS',       'Manage volunteers',         'Edit volunteer records and applications', 'VOLUNTEERS'),
  ('APPROVE_VOLUNTEER',       'Approve volunteers',        'Approve or reject volunteer applications', 'VOLUNTEERS'),
  ('EXPORT_VOLUNTEERS',       'Export volunteers',         'Export volunteer records to CSV', 'VOLUNTEERS'),
  ('VIEW_ARTICLE',            'View news',                 'Read news articles', 'NEWS'),
  ('MANAGE_ARTICLE',          'Manage news',               'Create and edit news articles', 'NEWS'),
  ('PUBLISH_ARTICLE',         'Publish news',              'Publish or archive news articles', 'NEWS'),
  ('MANAGE_NEWS_CATEGORY',    'Manage news categories',    'Create and edit news categories', 'NEWS'),
  ('VIEW_EVENT',              'View events',               'Read events', 'EVENTS'),
  ('MANAGE_EVENT',            'Manage events',             'Create and edit events', 'EVENTS'),
  ('PUBLISH_EVENT',           'Publish events',            'Publish or cancel events', 'EVENTS'),
  ('VIEW_GALLERY',            'View gallery',              'Read gallery albums', 'GALLERY'),
  ('MANAGE_GALLERY',          'Manage gallery',            'Create albums and add or remove images', 'GALLERY'),
  ('VIEW_REPORT',             'View reports',              'Read reports and transparency documents', 'REPORTS'),
  ('MANAGE_REPORT',           'Manage reports',            'Upload and edit reports', 'REPORTS'),
  ('PUBLISH_REPORT',          'Publish reports',           'Publish or archive reports', 'REPORTS'),
  ('VIEW_INQUIRY',            'View inquiries',            'Read contact and partnership inquiries', 'INQUIRIES'),
  ('MANAGE_INQUIRY',          'Manage inquiries',          'Update inquiry status and notes', 'INQUIRIES'),
  ('VIEW_AUDIT_LOG',          'View audit log',            'Read the administrative audit trail', 'AUDIT'),
  ('VIEW_NOTIFICATION',       'View notifications',        'Receive in-app notifications', 'NOTIFICATIONS'),
  ('VIEW_SETTINGS',           'View settings',             'Read website settings', 'SETTINGS'),
  ('MANAGE_SETTINGS',         'Manage settings',           'Change website settings and branding', 'SETTINGS'),
  ('MANAGE_SECURITY_SETTINGS','Manage security settings',  'Change authentication and security policy', 'SETTINGS');

INSERT INTO role (code, name, description, system_role) VALUES
  ('SUPER_ADMIN',       'Super Administrator',  'Unrestricted access. Cannot be removed from the last active super administrator.', TRUE),
  ('ADMIN',             'Administrator',        'Day-to-day administration of content, people and operations.', TRUE),
  ('CONTENT_MANAGER',   'Content Manager',      'Owns public website content, publishing and media.', TRUE),
  ('PROJECT_MANAGER',   'Project Manager',      'Manages programs, projects and campaigns.', TRUE),
  ('VOLUNTEER_MANAGER', 'Volunteer Manager',    'Reviews volunteer applications and manages volunteers.', TRUE),
  ('FINANCE_MANAGER',   'Finance Manager',      'Records and verifies donations and publishes financial documents.', TRUE),
  ('EDITOR',            'Editor',               'Drafts and edits content, submits for publishing approval.', TRUE),
  ('VIEWER',            'Viewer',               'Read-only access to permitted admin areas.', TRUE);

-- SUPER_ADMIN receives every permission.
INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r CROSS JOIN permission p WHERE r.code = 'SUPER_ADMIN';

-- ADMIN receives everything except security-settings management.
INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r CROSS JOIN permission p
WHERE r.code = 'ADMIN' AND p.code <> 'MANAGE_SECURITY_SETTINGS';

-- Helper predicate: insert a grant if the permission exists.
INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code IN (
  'VIEW_DASHBOARD','VIEW_PAGE','MANAGE_PAGE','PUBLISH_PAGE','MANAGE_HOMEPAGE','MANAGE_NAVIGATION',
  'VIEW_MEDIA','MANAGE_MEDIA','VIEW_PROGRAM','MANAGE_PROGRAM','PUBLISH_PROGRAM',
  'VIEW_ARTICLE','MANAGE_ARTICLE','PUBLISH_ARTICLE','MANAGE_NEWS_CATEGORY',
  'VIEW_EVENT','MANAGE_EVENT','PUBLISH_EVENT','VIEW_GALLERY','MANAGE_GALLERY',
  'VIEW_REPORT','MANAGE_REPORT','PUBLISH_REPORT','VIEW_SETTINGS','VIEW_NOTIFICATION'
) WHERE r.code = 'CONTENT_MANAGER';

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code IN (
  'VIEW_DASHBOARD','VIEW_PROGRAM','VIEW_PROJECT','MANAGE_PROJECT','PUBLISH_PROJECT',
  'VIEW_CAMPAIGN','MANAGE_CAMPAIGN','PUBLISH_CAMPAIGN','VIEW_MEDIA','MANAGE_MEDIA','VIEW_NOTIFICATION'
) WHERE r.code = 'PROJECT_MANAGER';

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code IN (
  'VIEW_DASHBOARD','VIEW_VOLUNTEER','MANAGE_VOLUNTEERS','APPROVE_VOLUNTEER','EXPORT_VOLUNTEERS',
  'VIEW_INQUIRY','MANAGE_INQUIRY','VIEW_MEDIA','MANAGE_MEDIA','VIEW_NOTIFICATION'
) WHERE r.code = 'VOLUNTEER_MANAGER';

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code IN (
  'VIEW_DASHBOARD','VIEW_DONATION','MANAGE_DONATIONS','EXPORT_DONATIONS','VIEW_FINANCIALS',
  'VIEW_CAMPAIGN','VIEW_REPORT','MANAGE_REPORT','PUBLISH_REPORT','VIEW_NOTIFICATION','VIEW_INQUIRY'
) WHERE r.code = 'FINANCE_MANAGER';

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code IN (
  'VIEW_DASHBOARD','VIEW_PAGE','MANAGE_PAGE','VIEW_MEDIA','MANAGE_MEDIA',
  'VIEW_PROGRAM','MANAGE_PROGRAM','VIEW_ARTICLE','MANAGE_ARTICLE','MANAGE_NEWS_CATEGORY',
  'VIEW_EVENT','MANAGE_EVENT','VIEW_GALLERY','MANAGE_GALLERY','VIEW_NOTIFICATION'
) WHERE r.code = 'EDITOR';

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id FROM role r JOIN permission p ON p.code = 'VIEW_DASHBOARD'
WHERE r.code = 'VIEWER';

-- ---------------------------------------------------------------------
-- Website settings (placeholder branding — replace from Admin ▸ Settings)
-- ---------------------------------------------------------------------
INSERT INTO site_setting (setting_key, setting_value, value_type, setting_group, label, description, is_public, sort_order) VALUES
  ('site.name',              '',                             'TEXT',     'BRANDING', 'NGO name', 'Leave empty until the client supplies the registered name. The site falls back to a neutral placeholder until then.', TRUE, 10),
  ('site.short_name',        '',                             'TEXT',     'BRANDING', 'Short name', 'Used where space is limited.', TRUE, 20),
  ('site.tagline',           'Opening doors to learning for every child', 'TEXT', 'BRANDING', 'Tagline', 'Short line shown under the logo.', TRUE, 30),
  ('site.description',       'A configurable education NGO platform for Karachi. Replace this description from the admin panel before launch.', 'TEXTAREA', 'BRANDING', 'Organisation description', 'Used as the default SEO description.', TRUE, 40),
  ('site.logo_url',          '',                             'IMAGE',    'BRANDING', 'Logo', 'Upload a logo in the media library and paste its URL.', TRUE, 50),
  ('site.favicon_url',       '',                             'IMAGE',    'BRANDING', 'Favicon', 'Square icon, at least 64x64 pixels.', TRUE, 60),
  ('site.color_primary',     '#0F5C4E',                      'COLOR',    'BRANDING', 'Primary colour', 'Design token applied to the public site.', TRUE, 70),
  ('site.color_secondary',   '#C9922A',                      'COLOR',    'BRANDING', 'Secondary colour', 'Accent colour for calls to action.', TRUE, 80),
  ('site.color_accent',      '#123B36',                      'COLOR',    'BRANDING', 'Accent colour', 'Used for headings and navigation.', TRUE, 90),

  ('contact.email',          '',                             'EMAIL',    'CONTACT', 'Public email', 'Leave empty until the client supplies a real address.', TRUE, 10),
  ('contact.phone',          '',                             'TEXT',     'CONTACT', 'Public phone', 'Leave empty until the client supplies a real number.', TRUE, 20),
  ('contact.address_line1',  '',                             'TEXT',     'CONTACT', 'Address line 1', 'Street address.', TRUE, 30),
  ('contact.address_line2',  '',                             'TEXT',     'CONTACT', 'Address line 2', 'Area or building.', TRUE, 40),
  ('contact.city',           'Karachi',                      'TEXT',     'CONTACT', 'City', 'City shown in the footer.', TRUE, 50),
  ('contact.country',        'Pakistan',                     'TEXT',     'CONTACT', 'Country', 'Country shown in the footer.', TRUE, 60),
  ('contact.hours',          '',                             'TEXT',     'CONTACT', 'Office hours', 'Example: Mon–Fri, 10:00–17:00.', TRUE, 70),

  ('social.facebook',        '',                             'URL',      'SOCIAL', 'Facebook URL', 'Full URL.', TRUE, 10),
  ('social.instagram',       '',                             'URL',      'SOCIAL', 'Instagram URL', 'Full URL.', TRUE, 20),
  ('social.linkedin',        '',                             'URL',      'SOCIAL', 'LinkedIn URL', 'Full URL.', TRUE, 30),
  ('social.youtube',         '',                             'URL',      'SOCIAL', 'YouTube URL', 'Full URL.', TRUE, 40),
  ('social.x',               '',                             'URL',      'SOCIAL', 'X (Twitter) URL', 'Full URL.', TRUE, 50),

  ('seo.default_title',      '',                             'TEXT',     'SEO',      'Default page title', 'Used when a page has no specific title.', TRUE, 10),
  ('seo.default_description','Education NGO platform. Replace this with the organisation summary.', 'TEXTAREA', 'SEO', 'Default meta description', 'Keep under 160 characters.', TRUE, 20),
  ('seo.og_image_url',       '',                             'IMAGE',    'SEO',      'Default social share image', 'Recommended 1200x630 pixels.', TRUE, 30),
  ('seo.google_analytics_id','',                             'TEXT',     'SEO',      'Analytics ID', 'Optional. No tracking script is loaded when empty.', TRUE, 40),

  ('donation.bank_name',     '',                             'TEXT',     'DONATION', 'Bank name', 'Leave empty until the client supplies verified bank details.', TRUE, 10),
  ('donation.account_title', '',                             'TEXT',     'DONATION', 'Account title', 'Must match the NGO registration documents.', TRUE, 20),
  ('donation.account_number','',                             'TEXT',     'DONATION', 'Account number / IBAN', 'Shown on the donation information page.', TRUE, 30),
  ('donation.instructions',  'Online payment is not enabled on this platform yet. Donations are recorded by staff after the transfer is confirmed.', 'TEXTAREA', 'DONATION', 'Donation instructions', 'Explains how donations are currently processed.', TRUE, 40),
  ('donation.receipt_prefix','',                             'TEXT',     'DONATION', 'Receipt prefix', 'Prefix used when generating receipt numbers. Falls back to NGO when empty.', TRUE, 50),

  ('footer.about',           'This platform is configured for a Karachi-based education NGO. Branding and contact details are placeholders managed from the admin panel.', 'TEXTAREA', 'GENERAL', 'Footer about text', 'Short paragraph in the footer.', TRUE, 10),
  ('footer.copyright',       'All rights reserved.',         'TEXT',     'GENERAL', 'Copyright line', 'Appended after the year and NGO name in the footer, so do not repeat them here.', TRUE, 20),
  ('site.announcement',      '',                             'TEXT',     'GENERAL', 'Announcement bar', 'Optional message shown above the header.', TRUE, 30),

  ('security.captcha_enabled',        'true',  'BOOLEAN', 'SECURITY', 'Enable CAPTCHA', 'Server-side verification of Turnstile tokens on public forms and admin login.', FALSE, 10),
  ('security.captcha_always_on',      'false', 'BOOLEAN', 'SECURITY', 'Always challenge on login', 'When off, the login challenge only appears after a risk signal.', FALSE, 20),
  ('security.max_failed_logins',      '5',     'NUMBER',  'SECURITY', 'Failed login threshold', 'Attempts before a temporary lockout is applied.', FALSE, 30),
  ('security.lockout_minutes',        '15',    'NUMBER',  'SECURITY', 'Lockout duration (minutes)', 'How long an account stays locked.', FALSE, 40),
  ('security.require_2fa_for_admins', 'true',  'BOOLEAN', 'SECURITY', 'Require 2FA for privileged roles', 'Admins are prompted to enrol before privileged access is granted.', FALSE, 50),
  ('security.session_timeout_minutes','30',    'NUMBER',  'SECURITY', 'Idle session timeout (minutes)', 'Refresh sessions are rejected after this idle period.', FALSE, 60),
  ('security.public_forms_rate_limit', '10',   'NUMBER',  'SECURITY', 'Public form submissions per hour', 'Per IP address.', FALSE, 70);

-- ---------------------------------------------------------------------
-- Navigation
-- ---------------------------------------------------------------------
INSERT INTO navigation_item (location, label, url, sort_order) VALUES
  ('HEADER', 'Home',        '/', 10),
  ('HEADER', 'About',       '/about', 20),
  ('HEADER', 'Programs',    '/programs', 30),
  ('HEADER', 'Projects',    '/projects', 40),
  ('HEADER', 'Campaigns',   '/campaigns', 50),
  ('HEADER', 'News',        '/news', 60),
  ('HEADER', 'Events',      '/events', 70),
  ('HEADER', 'Get Involved','/volunteer', 80),
  ('HEADER', 'Contact',     '/contact', 90),
  ('FOOTER_LEGAL', 'Privacy Policy',    '/legal/privacy-policy', 10),
  ('FOOTER_LEGAL', 'Terms & Conditions', '/legal/terms-and-conditions', 20);

-- ---------------------------------------------------------------------
-- Sample CMS pages (SYSTEM pages back specific public routes)
-- ---------------------------------------------------------------------
INSERT INTO cms_page (slug, title, subtitle, excerpt, content_html, page_type, status, seo_title, seo_description, published_at, show_in_navigation, sort_order) VALUES
  ('about', '[Sample] About Us', 'Who we are',
   'A placeholder about page. Replace this content from Admin ▸ CMS ▸ Pages.',
   '<h2>Our organisation</h2><p>This is sample content supplied with the platform so that the layout, typography and navigation can be reviewed before real content is available. It does not describe a real organisation.</p><p>Replace it from <strong>Admin ▸ CMS ▸ Pages</strong>. Every heading, paragraph, image and call to action on the public site is editable.</p><h2>What we do</h2><p>Sample programme descriptions are available on the Programs page. When the client supplies verified details, update the programme records and this page together.</p>',
   'STANDARD', 'PUBLISHED', 'About Us', 'Sample about page for the education NGO platform.', now(), TRUE, 10),
  ('mission-vision', '[Sample] Mission & Vision', 'Why we exist',
   'Placeholder mission and vision statements.',
   '<h2>Mission</h2><p>Sample mission statement. Replace with the organisation''s approved mission.</p><h2>Vision</h2><p>Sample vision statement. Replace with the organisation''s approved vision.</p><h2>Values</h2><ul><li>Placeholder value one</li><li>Placeholder value two</li><li>Placeholder value three</li></ul>',
   'STANDARD', 'PUBLISHED', 'Mission & Vision', 'Sample mission and vision page.', now(), TRUE, 20),
  ('our-story', '[Sample] Our Story', 'How it started',
   'Placeholder history of the organisation.',
   '<h2>Background</h2><p>Sample background text. The timeline below is placeholder content and does not represent verified milestones.</p><h2>Timeline</h2><p>2019 — Placeholder entry.<br>2021 — Placeholder entry.<br>2023 — Placeholder entry.</p>',
   'STANDARD', 'PUBLISHED', 'Our Story', 'Sample organisational story.', now(), TRUE, 30),
  ('our-team', '[Sample] Our Team', 'The people behind the work',
   'Placeholder team page.',
   '<h2>Team</h2><p>Team profiles are added as staff accounts are created. This page is sample content; no real people are depicted.</p>',
   'STANDARD', 'PUBLISHED', 'Our Team', 'Sample team page.', now(), TRUE, 40),
  ('success-stories', '[Sample] Success Stories', 'Outcomes from our programmes',
   'Placeholder success stories index.',
   '<h2>Stories</h2><p>Sample stories are published individually and linked from this page. No real beneficiary information is included.</p>',
   'STANDARD', 'PUBLISHED', 'Success Stories', 'Sample success stories.', now(), TRUE, 50),
  ('our-impact', 'Our Impact', 'How we measure progress',
   'Impact figures are published only when verified.',
   '<h2>Measurement approach</h2><p>Impact statistics on this page are calculated from records entered in the admin panel. No figures are invented by the platform.</p><p>When no verified programme data has been recorded yet, the counters show zero rather than a placeholder number.</p>',
   'STANDARD', 'PUBLISHED', 'Our Impact', 'How the organisation measures educational impact.', now(), FALSE, 60),
  ('become-a-partner', 'Become a Partner', 'Work with us',
   'Partnership information and inquiry form.',
   '<h2>Partner with us</h2><p>Use the form on this page to start a partnership conversation. The form is delivered to the inquiries inbox in the admin panel.</p>',
   'STANDARD', 'PUBLISHED', 'Become a Partner', 'Partnership information for the NGO.', now(), FALSE, 70),
  ('donation-information', 'Donation Information', 'How donations are handled',
   'Current donation process and status of online payments.',
   '<h2>How donations work today</h2><p>Online payment is not enabled on this platform. Donations are recorded manually by the finance team after a bank transfer is confirmed, and only verified donations count towards a campaign total.</p><p>Bank details appear here once they have been supplied and verified by the organisation.</p>',
   'STANDARD', 'PUBLISHED', 'Donation Information', 'How donations are currently received and recorded.', now(), FALSE, 80),
  ('financial-transparency', 'Financial Transparency', 'Published documents',
   'Financial statements and audit documents are published here when available.',
   '<h2>Our commitment</h2><p>Annual reports, audited statements and policies are published in the Reports section as soon as they are approved for release. No financial figures are generated by this platform.</p>',
   'STANDARD', 'PUBLISHED', 'Financial Transparency', 'Published financial and governance documents.', now(), FALSE, 90),
  ('privacy-policy', 'Privacy Policy', 'How personal data is handled',
   'Template privacy policy — must be reviewed by the client before launch.',
   '<h2>Data we collect</h2><p>This template policy describes the data the platform processes: staff account details, volunteer applications, contact inquiries, and donation records. It is a starting point and must be reviewed by the organisation before publication.</p><h2>Why we process it</h2><p>To operate the website, respond to inquiries, manage volunteers and record donations.</p><h2>Retention</h2><p>Records are retained only as long as necessary for the purpose they were collected and for statutory record-keeping.</p><h2>Your rights</h2><p>Contact the organisation using the details on the contact page to request access, correction or deletion of your data.</p>',
   'LEGAL', 'PUBLISHED', 'Privacy Policy', 'Template privacy policy for the NGO platform.', now(), FALSE, 100),
  ('terms-and-conditions', 'Terms & Conditions', 'Terms of use',
   'Template terms and conditions — must be reviewed by the client before launch.',
   '<h2>Use of this website</h2><p>This template describes acceptable use of the website and its content. It must be reviewed by the organisation before launch.</p><h2>Content</h2><p>Editorial content is provided for information. Sample content is clearly labelled until replaced.</p><h2>Donations</h2><p>Any donation made in connection with this website is only considered received once the organisation confirms it in writing. The platform does not process card payments.</p>',
   'LEGAL', 'PUBLISHED', 'Terms & Conditions', 'Template terms and conditions.', now(), FALSE, 110);

-- Homepage sections
INSERT INTO homepage_section (section_key, section_type, title, subtitle, body, cta_label, cta_url, secondary_cta_label, secondary_cta_url, sort_order, enabled) VALUES
  ('hero', 'HERO', 'Every child deserves a classroom that works', 'We support education for children in Karachi through programmes that are measured, documented and published openly.',
   'This hero is sample content. Replace the headline, copy, imagery and calls to action from Admin ▸ CMS ▸ Homepage.',
   'Explore programmes', '/programs', 'Volunteer with us', '/volunteer', 10, TRUE),
  ('stats', 'STATS', 'Our impact in numbers', 'Counters are calculated from records in the admin panel. No figures are hardcoded.',
   NULL, NULL, NULL, NULL, NULL, 20, TRUE),
  ('programs', 'PROGRAMS', 'Education programmes', 'Structured support across the school journey.',
   NULL, 'All programmes', '/programs', NULL, NULL, 30, TRUE),
  ('featured-projects', 'PROJECTS', 'Projects on the ground', 'Where our work is happening now.',
   NULL, 'All projects', '/projects', NULL, NULL, 40, TRUE),
  ('campaigns', 'CAMPAIGNS', 'Active campaigns', 'Support a campaign that matches your priorities.',
   NULL, 'All campaigns', '/campaigns', NULL, NULL, 50, TRUE),
  ('impact-story', 'IMPACT_STORY', 'Learning is only real when it reaches the classroom', 'We publish programme results, annual reports and financial statements so supporters can judge our work on evidence.',
   NULL, 'Read our approach', '/our-impact', 'See reports', '/reports', 60, TRUE),
  ('news', 'NEWS', 'News and updates', 'What is happening across our programmes.',
   NULL, 'All news', '/news', NULL, NULL, 70, TRUE),
  ('cta-volunteer', 'CTA', 'Give your time, not just money', 'Volunteers support tutoring, mentoring and event delivery.',
   NULL, 'Apply to volunteer', '/volunteer', 'Partner with us', '/become-a-partner', 80, TRUE);

-- ---------------------------------------------------------------------
-- Sample programmes
-- ---------------------------------------------------------------------
INSERT INTO program (slug, title, short_description, description_html, icon, status, featured, sort_order, published_at) VALUES
  ('school-support', '[Sample] School Support', 'Fees, uniforms and learning materials for children at risk of dropping out.',
   '<p>Sample programme description. Replace with verified programme details.</p><h3>What it covers</h3><ul><li>Placeholder activity one</li><li>Placeholder activity two</li></ul>',
   'book-open', 'PUBLISHED', TRUE, 10, now()),
  ('after-school-learning', '[Sample] After-School Learning', 'Structured tutoring in literacy and numeracy after the school day.',
   '<p>Sample programme description. Replace with verified programme details.</p>',
   'pencil', 'PUBLISHED', TRUE, 20, now()),
  ('teacher-development', '[Sample] Teacher Development', 'Coaching and materials for teachers in partner schools.',
   '<p>Sample programme description. Replace with verified programme details.</p>',
   'presentation', 'PUBLISHED', FALSE, 30, now()),
  ('digital-literacy', '[Sample] Digital Literacy', 'Access to devices and foundational computer skills.',
   '<p>Sample programme description. Replace with verified programme details.</p>',
   'computer', 'PUBLISHED', FALSE, 40, now());

INSERT INTO project_category (slug, name) VALUES
  ('infrastructure', 'School Infrastructure'),
  ('learning-materials', 'Learning Materials'),
  ('scholarships', 'Scholarships'),
  ('community', 'Community Engagement');

INSERT INTO project (slug, title, category_id, program_id, short_description, description_html, location, status, publish_status, start_date, featured, published_at)
VALUES
  ('library-upgrade-pilot', '[Sample] Library Upgrade Pilot',
   (SELECT id FROM project_category WHERE slug = 'infrastructure'),
   (SELECT id FROM program WHERE slug = 'school-support'),
   'Refurbishing reading rooms in partner schools.',
   '<p>Sample project description. Replace with verified project details, dates and results.</p>',
   'Karachi', 'ACTIVE', 'PUBLISHED', CURRENT_DATE - 60, TRUE, now()),
  ('stem-kits-rollout', '[Sample] STEM Kit Rollout',
   (SELECT id FROM project_category WHERE slug = 'learning-materials'),
   (SELECT id FROM program WHERE slug = 'after-school-learning'),
   'Distribution of reusable science kits to classrooms.',
   '<p>Sample project description. Replace with verified project details, dates and results.</p>',
   'Karachi', 'ACTIVE', 'PUBLISHED', CURRENT_DATE - 30, TRUE, now()),
  ('teacher-coaching-cohort', '[Sample] Teacher Coaching Cohort',
   (SELECT id FROM project_category WHERE slug = 'community'),
   (SELECT id FROM program WHERE slug = 'teacher-development'),
   'A structured coaching cohort for partner-school teachers.',
   '<p>Sample project description. Replace with verified project details, dates and results.</p>',
   'Karachi', 'PLANNED', 'PUBLISHED', CURRENT_DATE + 14, FALSE, now()),
  ('scholarship-cycle', '[Sample] Scholarship Cycle',
   (SELECT id FROM project_category WHERE slug = 'scholarships'),
   (SELECT id FROM program WHERE slug = 'school-support'),
   'Renewal support for students continuing secondary education.',
   '<p>Sample project description. Replace with verified project details, dates and results.</p>',
   'Karachi', 'COMPLETED', 'PUBLISHED', CURRENT_DATE - 300, FALSE, now());

INSERT INTO campaign (slug, title, short_description, description_html, goal_amount, currency, start_date, end_date, status, featured, published_at) VALUES
  ('build-a-reading-room', '[Sample] Build a Reading Room', 'Help equip a reading room with shelves, lighting and books.',
   '<p>Sample campaign description. Goal amounts are illustrative and not verified financial commitments.</p>',
   1500000.00, 'PKR', CURRENT_DATE - 30, CURRENT_DATE + 60, 'PUBLISHED', TRUE, now()),
  ('sponsor-a-school-year', '[Sample] Sponsor a School Year', 'Cover the school-year costs for students at risk of dropping out.',
   '<p>Sample campaign description. Goal amounts are illustrative and not verified financial commitments.</p>',
   2500000.00, 'PKR', CURRENT_DATE - 10, CURRENT_DATE + 120, 'PUBLISHED', TRUE, now());

INSERT INTO news_category (slug, name) VALUES
  ('programme-updates', 'Programme Updates'),
  ('announcements', 'Announcements'),
  ('stories', 'Stories');

INSERT INTO news_article (slug, title, category_id, excerpt, content_html, author_name, status, featured, published_at, tags)
VALUES
  ('sample-programme-update-term-two', '[Sample] Programme update: term two',
   (SELECT id FROM news_category WHERE slug = 'programme-updates'),
   'A placeholder update about the second term of programming.',
   '<p>Sample article body. Replace with real editorial content before launch.</p>',
   'Communications', 'PUBLISHED', TRUE, now() - INTERVAL '2 days', 'programmes,update'),
  ('sample-volunteer-intake', '[Sample] Volunteer intake opens',
   (SELECT id FROM news_category WHERE slug = 'announcements'),
   'Placeholder announcement about volunteer recruitment.',
   '<p>Sample article body. Replace with real editorial content before launch.</p>',
   'Communications', 'PUBLISHED', FALSE, now() - INTERVAL '9 days', 'volunteers,recruitment'),
  ('sample-classroom-story', '[Sample] A classroom story',
   (SELECT id FROM news_category WHERE slug = 'stories'),
   'Placeholder story from a partner classroom.',
   '<p>Sample article body. No real beneficiaries are described.</p>',
   'Communications', 'PUBLISHED', FALSE, now() - INTERVAL '20 days', 'stories,classrooms'),
  ('sample-annual-review', '[Sample] Annual review milestones',
   (SELECT id FROM news_category WHERE slug = 'announcements'),
   'Placeholder summary of review milestones.',
   '<p>Sample article body. Replace with real editorial content before launch.</p>',
   'Communications', 'PUBLISHED', FALSE, now() - INTERVAL '35 days', 'reports,governance');

INSERT INTO event (slug, title, description_html, location_name, address, starts_at, ends_at, status, featured, published_at)
VALUES
  ('sample-volunteer-orientation', '[Sample] Volunteer orientation',
   '<p>Sample event description. Replace with real event details.</p>',
   'Community Hall (sample)', NULL, now() + INTERVAL '12 days', now() + INTERVAL '12 days 2 hours', 'PUBLISHED', TRUE, now()),
  ('sample-open-day', '[Sample] Open day for partner schools',
   '<p>Sample event description. Replace with real event details.</p>',
   'Partner School (sample)', NULL, now() + INTERVAL '30 days', NULL, 'PUBLISHED', FALSE, now()),
  ('sample-teacher-workshop', '[Sample] Teacher workshop',
   '<p>Sample event description. Replace with real event details.</p>',
   'Training Centre (sample)', NULL, now() + INTERVAL '52 days', NULL, 'PUBLISHED', FALSE, now());

INSERT INTO gallery_album (slug, title, description, status, sort_order) VALUES
  ('sample-classrooms', '[Sample] In the classroom', 'Placeholder album using platform placeholder imagery.', 'PUBLISHED', 10),
  ('sample-community-events', '[Sample] Community events', 'Placeholder album using platform placeholder imagery.', 'PUBLISHED', 20);
