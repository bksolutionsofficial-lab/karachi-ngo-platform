-- Replace the generic partner placeholder with a profile-based overview.
-- Keep the existing Partner page, template, form and call-to-action unchanged.

UPDATE cms_page
   SET title = 'Partner with SDDO',
       subtitle = 'Collaborate on locally led development initiatives across Sindh.',
       excerpt = 'Explore ways to work with Sindh Desert Development Organization across education, skills, inclusion, health and resilience.',
       content_html = $$
<h2>Partnerships built around local priorities</h2>
<p>Sindh Desert Development Organization works with communities and institutions to design and deliver inclusive, evidence-informed development activities. Partnership scope is agreed to match community priorities, location, duration and each organization’s documented role.</p>

<h2>Ways to work with SDDO</h2>
<ul>
  <li>Co-design or support education and non-formal learning activities.</li>
  <li>Collaborate on vocational skills, youth development and livelihoods.</li>
  <li>Support disability inclusion, accessibility and assistive-technology work.</li>
  <li>Contribute technical expertise to health, humanitarian or climate-resilience activities.</li>
  <li>Work together on research, assessments, monitoring or education-system strengthening.</li>
  <li>Discuss appropriate in-kind, institutional or employee-volunteering support.</li>
</ul>

<h2>Organizations referenced in SDDO’s profile</h2>
<p>The supplied profile references the organizations below across different activities and time periods. They include donors, government counterparts, technical collaborators, platforms and other organizations. This list does not mean every relationship is current, funded or a formal institutional partnership; the role and dates should be confirmed for each engagement.</p>
<ul>
  <li>Sindh Education Foundation (SEF)</li>
  <li>Department of Empowerment of Persons with Disabilities (DEPD), Government of Sindh</li>
  <li>UNESCO-IIEP and the Ministry of Federal Education and Professional Training (MoFEPT)</li>
  <li>UNFPA, USAID, ActionAid, Community World Service Asia and DAI</li>
  <li>CISCO Networking Academy, RobotMEA and RDF</li>
  <li>AWAZ CDS, Sindh Bank, SUPARCO and other local institutions named in activity records</li>
</ul>

<h2>Networks and platforms referenced</h2>
<p>The profile also refers to participation or engagement with the National Humanitarian Network (NHN), PSEA Network Sindh Chapter, MenEngage, Pakistan Development Alliance (district-level membership), PAFEC, APSSF and SPHF-related activities. Participation should be described according to its documented form, such as membership, coordination or network engagement.</p>

<h2>Start a conversation</h2>
<p>Tell us about your organization, the community or issue you want to work on, and the type of collaboration you have in mind. Our team can discuss whether there is a suitable, documented way to work together.</p>
$$,
       seo_title = 'Partner with SDDO | Sindh Desert Development Organization',
       seo_description = 'Explore partnership opportunities with SDDO across education, skills, disability inclusion, humanitarian assistance, health and climate resilience.',
       published_at = COALESCE(published_at, now()),
       updated_at = now()
 WHERE slug = 'become-a-partner'
   AND deleted_at IS NULL;
