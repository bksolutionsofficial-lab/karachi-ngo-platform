-- Populate only missing structural rows and refresh unchanged demo copy. Existing editorial
-- choices, uploaded images and visibility settings are kept.
INSERT INTO homepage_section (section_key, section_type, title, subtitle, body, cta_label, cta_url, sort_order, enabled)
VALUES
 ('story','RICH_TEXT','Working with communities across Sindh','About us','SDDO works alongside underserved communities to strengthen education, skills, inclusion and resilience across Sindh.','Learn about SDDO','/about',15,true),
 ('transparency','RICH_TEXT','Transparency and accountability',NULL,NULL,NULL,NULL,65,true)
ON CONFLICT (section_key) DO NOTHING;

UPDATE homepage_section SET title='Our programmes', subtitle='Education, skills, inclusion and community development.', cta_label='View all programmes'
WHERE section_key='programs' AND title='Education programmes' AND subtitle='Structured support across the school journey.';
UPDATE homepage_section SET title='Projects in action', subtitle='Explore active and completed projects across our communities.'
WHERE section_key='featured-projects' AND title='Projects on the ground' AND subtitle='Where our work is happening now.';
UPDATE homepage_section SET title='Our impact, in published figures.', subtitle='Figures are based on published records.', sort_order=45
WHERE section_key='stats' AND title='Our impact in numbers' AND subtitle='Counters are calculated from records in the admin panel. No figures are hardcoded.';
UPDATE homepage_section SET title='Support a cause', subtitle='Support a campaign that matches your priorities.'
WHERE section_key='campaigns' AND title='Active campaigns';
UPDATE homepage_section SET title='Latest news and updates', subtitle='News from our programmes and community.'
WHERE section_key='news' AND title='News and updates' AND subtitle='What is happening across our programmes.';
UPDATE homepage_section SET title='Get involved', subtitle='Choose how you would like to support SDDO.', cta_label='Volunteer'
WHERE section_key='cta-volunteer' AND title='Give your time, not just money' AND subtitle='Volunteers support tutoring, mentoring and event delivery.';
-- The neutral public fallback becomes a real editable slide, without promoting old demo copy.
UPDATE homepage_section SET title='Opening doors to opportunity across Sindh.', subtitle='Sindh Desert Development Organization',
 body='Explore our education, skills, inclusion and community development programmes.', enabled=true,
 cta_label='Support our mission', cta_url='/donation-information', secondary_cta_label='Explore our work', secondary_cta_url='/programs'
WHERE section_key='hero' AND enabled=false AND title='Every child deserves a classroom that works' AND image_id IS NULL;
