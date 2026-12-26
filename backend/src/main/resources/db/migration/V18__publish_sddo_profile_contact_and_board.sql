-- Publish the client-supplied SDDO profile in the existing About page and
-- fill only the empty/known-seed public contact settings. No page or UI is added.
-- The board roster below is the user's explicit selection from printed page 06
-- of the supplied organization profile.

UPDATE cms_page
   SET title = 'About Sindh Desert Development Organization',
       subtitle = 'Working alongside communities across Sindh',
       excerpt = 'A community-rooted development organization working to improve wellbeing, opportunity and resilience for underserved communities in Sindh, Pakistan.',
       content_html = $$
<h2>Who we are</h2>
<p>Sindh Desert Development Organization (SDDO) is a community-rooted development organization working to improve the wellbeing, opportunities and resilience of underserved communities in Sindh, Pakistan. SDDO combines local knowledge, field-based implementation and institutional partnerships to deliver inclusive programmes.</p>

<h2>Our vision</h2>
<p>Communities across Sindh, particularly underserved and climate-vulnerable populations, enjoy equitable access to quality services, dignified livelihoods and opportunities to participate in sustainable development.</p>

<h2>Our mission</h2>
<p>To work alongside communities and institutions to design and deliver inclusive, evidence-informed and accountable development interventions that strengthen human capabilities, improve access to essential services and build resilience.</p>

<h2>Our areas of work</h2>
<ul>
  <li><strong>Education:</strong> inclusive schooling, school support and non-formal and accelerated learning.</li>
  <li><strong>Skills and livelihoods:</strong> TVET, youth development, vocational skills and livelihood pathways.</li>
  <li><strong>Disability inclusion:</strong> accessibility, referrals and assistive-device initiatives with relevant institutions.</li>
  <li><strong>Health and humanitarian support:</strong> community health promotion, relief and social-protection activities.</li>
  <li><strong>Climate resilience:</strong> climate-aware community work, green skills and sustainable livelihoods.</li>
  <li><strong>Research and governance:</strong> research, assessment and education-system assignments.</li>
</ul>

<h2>Where we work</h2>
<p>SDDO reports operational presence in Umerkot, Tharparkar, Karachi (including Malir) and Jamshoro, with work in other districts when assignments and partnerships require it.</p>

<h2>Board of Directors</h2>
<ul>
  <li><strong>Gul Hassan</strong> — Chairman</li>
  <li><strong>Akram Ali</strong> — Finance Secretary</li>
  <li><strong>Dr Anila Gopang</strong> — General Secretary</li>
  <li><strong>Colonel Dr Abdul Hafeez</strong> — Member</li>
  <li><strong>Dr Waqar Jalil</strong> — Member</li>
  <li><strong>Prof. Najma Bhutto</strong> — Member</li>
</ul>

<h2>Contact and offices</h2>
<p><strong>Head office:</strong> Near Civil Hospital, Thar Bazar, Umerkot, Sindh, Pakistan.</p>
<p><strong>Karachi site office:</strong> ARB School System, Kachhi Colony, Memon Goth, Malir, Karachi.</p>
<p><strong>Telephone:</strong> 0238-570342; 0331-3885606<br><strong>Email:</strong> <a href="mailto:sddoukt@gmail.com">sddoukt@gmail.com</a></p>
$$,
       status = 'PUBLISHED',
       seo_title = 'About SDDO | Sindh Desert Development Organization',
       seo_description = 'Learn about SDDO, its mission, development programmes, Board of Directors and offices serving communities across Sindh.',
       published_at = COALESCE(published_at, now()),
       updated_at = now()
 WHERE slug = 'about'
   AND deleted_at IS NULL;

-- Main Umerkot office contact. Preserve any values an administrator has already
-- entered; replace only blank settings or the original seed placeholder city.
UPDATE site_setting
   SET setting_value = 'sddoukt@gmail.com', updated_at = now()
 WHERE setting_key = 'contact.email'
   AND (setting_value IS NULL OR btrim(setting_value) = '');

UPDATE site_setting
   SET setting_value = '0238-570342', updated_at = now()
 WHERE setting_key = 'contact.phone'
   AND (setting_value IS NULL OR btrim(setting_value) = '');

UPDATE site_setting
   SET setting_value = 'Near Civil Hospital, Thar Bazar', updated_at = now()
 WHERE setting_key = 'contact.address_line1'
   AND (setting_value IS NULL OR btrim(setting_value) = '');

UPDATE site_setting
   SET setting_value = 'Umerkot', updated_at = now()
 WHERE setting_key = 'contact.city'
   AND (setting_value IS NULL OR btrim(setting_value) = '' OR setting_value = 'Karachi');

UPDATE site_setting
   SET setting_value = 'Pakistan', updated_at = now()
 WHERE setting_key = 'contact.country'
   AND (setting_value IS NULL OR btrim(setting_value) = '');

UPDATE site_setting
   SET setting_value = 'A community-rooted development organization working with underserved communities across Sindh in education, skills and livelihoods, disability inclusion, health and climate resilience.',
       updated_at = now()
 WHERE setting_key = 'footer.about'
   AND (setting_value IS NULL OR btrim(setting_value) = '' OR setting_value LIKE 'This platform is configured%');

UPDATE site_setting
   SET setting_value = 'Sindh Desert Development Organization works with communities and institutions across Sindh to deliver inclusive, evidence-informed development programmes.',
       updated_at = now()
 WHERE setting_key = 'site.description'
   AND (setting_value IS NULL OR btrim(setting_value) = '' OR setting_value LIKE 'A configurable education NGO platform%');

UPDATE site_setting
   SET setting_value = 'Sindh Desert Development Organization works with communities across Sindh on education, livelihoods, inclusion, health and climate resilience.',
       updated_at = now()
 WHERE setting_key = 'seo.default_description'
   AND (setting_value IS NULL OR btrim(setting_value) = '' OR setting_value LIKE 'Education NGO platform%');
