-- Replace the remaining generic About heading and placeholder project listing
-- with the supplied SDDO profile data. This uses existing CMS/program/project
-- screens only; it does not add new page templates or UI controls.

UPDATE cms_page
   SET title = 'About SDDO',
       subtitle = 'A community-rooted organization working with underserved communities across Sindh.',
       excerpt = 'Sindh Desert Development Organization works alongside communities and institutions to improve wellbeing, opportunity and resilience across Sindh.',
       seo_title = 'About SDDO | Sindh Desert Development Organization',
       seo_description = 'Learn about SDDO and its community-rooted development work across Sindh.',
       updated_at = now()
 WHERE slug = 'about'
   AND deleted_at IS NULL;

-- The old scholarship card came from generic seed copy, not the supplied profile.
-- Retire only that untouched seed row; keep any other editor-authored projects intact.
UPDATE project
   SET publish_status = 'DRAFT',
       published_at = NULL,
       updated_at = now()
 WHERE slug = 'scholarship-cycle'
   AND title = 'Scholarship Cycle'
   AND short_description = 'A yearly cycle of school scholarships for children whose families cannot cover the fees.'
   AND deleted_at IS NULL;

INSERT INTO program (slug, title, short_description, description_html, icon, status, featured, sort_order, published_at)
VALUES
  ('inclusive-education-and-school-management', 'Inclusive Education & School Management',
   'School operations, student support, teacher development and inclusive, child-centred learning.',
   '<p>SDDO supports access to quality education through school operations, community engagement, student support and coordination with education-sector institutions. The ARB School System provides a platform for free schooling in underserved communities.</p>',
   'book-open', 'PUBLISHED', TRUE, 10, now()),
  ('non-formal-education-and-accelerated-learning', 'Non-Formal Education & Accelerated Learning',
   'Flexible learning for out-of-school, never-enrolled and dropout children in remote communities.',
   '<p>Non-formal education work can include learner identification, enrolment support, facilitator deployment, teaching materials, attendance and assessment tracking, community engagement and transition planning.</p>',
   'pencil', 'PUBLISHED', TRUE, 20, now()),
  ('tvet-youth-development-and-livelihoods', 'TVET, Youth Development & Livelihoods',
   'Vocational, entrepreneurship, digital and market-oriented skills for youth and adults.',
   '<p>SDDO describes skills and livelihoods work in vocational training, entrepreneurship, digital and financial literacy, and practical pathways toward income generation.</p>',
   'briefcase', 'PUBLISHED', TRUE, 30, now()),
  ('disability-inclusion-and-assistive-technology', 'Disability Inclusion & Assistive Technology',
   'Improving access and participation through inclusive education, referrals and assistive-device initiatives.',
   '<p>Work described in the profile includes community identification, referrals, awareness, accessibility-focused education support and assistive-device interventions with relevant institutions.</p>',
   'users', 'PUBLISHED', TRUE, 40, now()),
  ('humanitarian-health-and-social-protection', 'Humanitarian Assistance, Health & Social Protection',
   'Community health promotion, emergency support and relief activities with transparent distribution.',
   '<p>SDDO reports community-level humanitarian and relief activities, including health-related support and emergency mobilization, with attention to people facing heightened vulnerability.</p>',
   'heart', 'PUBLISHED', FALSE, 50, now()),
  ('climate-resilience-and-green-skills', 'Climate Resilience & Green Skills',
   'Climate-aware community engagement, resilient livelihoods and green skills in climate-stressed areas.',
   '<p>The profile describes resilience-oriented approaches such as sustainable livelihoods, green skills and exploration of resource-efficient solutions in drought-affected settings.</p>',
   'leaf', 'PUBLISHED', FALSE, 60, now()),
  ('research-governance-and-education-systems', 'Research, Governance & Education Systems',
   'Research and assessments on education leadership, governance, inclusion and vocational pathways.',
   '<p>SDDO reports research, assessment and policy-oriented assignments. Each assignment should be described according to SDDO’s documented role and verified outputs.</p>',
   'search', 'PUBLISHED', FALSE, 70, now())
ON CONFLICT (slug) WHERE deleted_at IS NULL
DO UPDATE SET
  title = EXCLUDED.title,
  short_description = EXCLUDED.short_description,
  description_html = EXCLUDED.description_html,
  icon = EXCLUDED.icon,
  status = 'PUBLISHED',
  featured = EXCLUDED.featured,
  sort_order = EXCLUDED.sort_order,
  published_at = COALESCE(program.published_at, now()),
  updated_at = now();

-- Rename the four seed categories to match the profile, then add the additional
-- sectors needed to filter the selected-project cards.
UPDATE project_category SET name = 'School & Digital Infrastructure', updated_at = now() WHERE slug = 'infrastructure';
UPDATE project_category SET name = 'Education & Learning', updated_at = now() WHERE slug = 'learning-materials';
UPDATE project_category SET name = 'Inclusive Education', updated_at = now() WHERE slug = 'scholarships';
UPDATE project_category SET name = 'Community & Humanitarian Response', updated_at = now() WHERE slug = 'community';

INSERT INTO project_category (slug, name) VALUES
  ('non-formal-education', 'Non-Formal Education'),
  ('research-evaluation', 'Research & Evaluation'),
  ('disability-inclusion', 'Disability Inclusion'),
  ('skills-livelihoods', 'Skills & Livelihoods'),
  ('inclusive-education', 'Inclusive Education')
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, updated_at = now();

-- Selected funded projects from the supplied organizational profile. Reported
-- reach/device totals and grant figures are deliberately omitted because the PDF
-- itself flags them for reconciliation before public reporting.
INSERT INTO project (
  slug, title, category_id, program_id, short_description, description_html,
  location, status, publish_status, start_date, end_date, budget_amount,
  spent_amount, beneficiary_count, featured, seo_title, seo_description, published_at
)
VALUES
  ('aaltp-umerkot-kunri', 'Adolescent & Adult Learning and Training Program (AALTP)',
   (SELECT id FROM project_category WHERE slug = 'non-formal-education'),
   (SELECT id FROM program WHERE slug = 'non-formal-education-and-accelerated-learning'),
   'SEF-supported literacy and vocational-skills work in Umerkot and Kunri, reported from 2024 onward.',
   '<p><strong>Partner:</strong> Sindh Education Foundation (SEF)</p><p><strong>Reported period:</strong> 2024 onward</p><p><strong>Locations:</strong> Umerkot and Kunri.</p><p>The profile describes a dual-track initiative combining foundational learning with vocational skills. Learner and centre totals are not shown here pending verification.</p>',
   'Umerkot and Kunri', 'ACTIVE', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, TRUE,
   'AALTP | SDDO Projects', 'Literacy and skills initiative in Umerkot and Kunri.', now()),
  ('arb-school-system-karachi', 'Foundation-Assisted ARB School System — Karachi',
   (SELECT id FROM project_category WHERE slug = 'inclusive-education'),
   (SELECT id FROM program WHERE slug = 'inclusive-education-and-school-management'),
   'SEF-supported free schooling in Memon Goth, Karachi; listed among the profile’s active projects.',
   '<p><strong>Partner:</strong> Sindh Education Foundation (SEF)</p><p><strong>Location:</strong> Memon Goth, Malir, Karachi.</p><p>The profile describes the ARB School System as a free, inclusive school serving an underserved community.</p>',
   'Memon Goth, Malir, Karachi', 'ACTIVE', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, TRUE,
   'ARB School System Karachi | SDDO Projects', 'SEF-supported school initiative in Memon Goth, Karachi.', now() - interval '1 second'),
  ('assistive-devices-cm-fund', 'Assistive Devices Distribution Programme — CM Fund',
   (SELECT id FROM project_category WHERE slug = 'disability-inclusion'),
   (SELECT id FROM program WHERE slug = 'disability-inclusion-and-assistive-technology'),
   'Disability-inclusion initiative reported from July 2025 in Umerkot, Kunri, Mithi and Malir.',
   '<p><strong>Partners listed in the profile:</strong> Chief Minister’s Fund, Government of Sindh; DEPD; SDDO.</p><p><strong>Reported period:</strong> July 2025 onward; completion date to be confirmed.</p><p><strong>Locations:</strong> Umerkot, Kunri, Mithi and Malir, Karachi.</p><p>The stated purpose is to improve mobility, independence and participation. Device and camp totals are omitted pending reconciliation.</p>',
   'Umerkot, Kunri, Mithi and Malir', 'ACTIVE', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, TRUE,
   'Assistive Devices Programme | SDDO Projects', 'Disability-inclusion and assistive-device work across Sindh and Karachi.', now() - interval '2 seconds'),
  ('nfe-centres-umerkot', 'Operationalization of NFE Centres — Umerkot',
   (SELECT id FROM project_category WHERE slug = 'non-formal-education'),
   (SELECT id FROM program WHERE slug = 'non-formal-education-and-accelerated-learning'),
   'Non-formal learning initiative in Umerkot; the profile lists a two-year implementation period.',
   '<p><strong>Programme:</strong> DL&amp;NFE</p><p><strong>Location:</strong> District Umerkot.</p><p>The supplied profile describes the operationalization of non-formal education centres. It does not provide exact start and end dates; enrolment totals are omitted pending verification.</p>',
   'District Umerkot', 'ACTIVE', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'NFE Centres Umerkot | SDDO Projects', 'Non-formal education centre initiative in Umerkot.', now() - interval '3 seconds'),
  ('nfe-centres-tharparkar', 'Operationalization of NFE Centres — Tharparkar',
   (SELECT id FROM project_category WHERE slug = 'non-formal-education'),
   (SELECT id FROM program WHERE slug = 'non-formal-education-and-accelerated-learning'),
   'Non-formal learning initiative in Tharparkar; the profile lists a two-year implementation period.',
   '<p><strong>Programme:</strong> DL&amp;NFE</p><p><strong>Location:</strong> District Tharparkar.</p><p>The supplied profile describes the operationalization of non-formal education centres. It does not provide exact start and end dates; enrolment totals are omitted pending verification.</p>',
   'District Tharparkar', 'ACTIVE', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'NFE Centres Tharparkar | SDDO Projects', 'Non-formal education centre initiative in Tharparkar.', now() - interval '4 seconds'),
  ('computer-lab-arb-sindh-bank', 'Computer Lab at ARB — Sindh Bank',
   (SELECT id FROM project_category WHERE slug = 'infrastructure'),
   (SELECT id FROM program WHERE slug = 'tvet-youth-development-and-livelihoods'),
   'Digital-learning infrastructure at ARB School, Memon Goth, Karachi (2025).',
   '<p><strong>Partner:</strong> Sindh Bank</p><p><strong>Reported year:</strong> 2025</p><p><strong>Location:</strong> Memon Goth, Karachi.</p><p>The profile lists a computer-lab initiative supporting digital learning at ARB School.</p>',
   'Memon Goth, Karachi', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'Computer Lab at ARB | SDDO Projects', 'Sindh Bank-supported computer lab at ARB School.', now() - interval '5 seconds'),
  ('dems-study-unesco-iiep-mofept', 'Study on District Education Managers (DEMs)',
   (SELECT id FROM project_category WHERE slug = 'research-evaluation'),
   (SELECT id FROM program WHERE slug = 'research-governance-and-education-systems'),
   'UNESCO-IIEP and MoFEPT research consultancy across Umerkot, Mirpurkhas, Hyderabad and Thar (June–July 2024).',
   '<p><strong>Partners listed in the profile:</strong> UNESCO-IIEP and MoFEPT</p><p><strong>Reported period:</strong> June–July 2024</p><p><strong>Locations:</strong> Umerkot, Mirpurkhas, Hyderabad and Tharparkar.</p><p>The profile describes research consultancy, surveys and policy recommendations.</p>',
   'Umerkot, Mirpurkhas, Hyderabad and Tharparkar', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'DEMs Study | SDDO Projects', 'Education leadership and governance research assignment.', now() - interval '6 seconds'),
  ('arb-school-umerkot-enrollment-2025', 'Foundation-Assisted ARB School — Umerkot',
   (SELECT id FROM project_category WHERE slug = 'inclusive-education'),
   (SELECT id FROM program WHERE slug = 'inclusive-education-and-school-management'),
   'SEF-supported school initiative and completed enrolment drive in Samman Muhalla, Umerkot (2025).',
   '<p><strong>Partner:</strong> Sindh Education Foundation (SEF)</p><p><strong>Reported year:</strong> 2025</p><p><strong>Location:</strong> Samman Muhalla, Umerkot.</p><p>The profile states that the enrolment drive was completed. Enrolment totals are omitted pending verification.</p>',
   'Samman Muhalla, Umerkot', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'ARB School Umerkot | SDDO Projects', 'SEF-supported school initiative in Umerkot.', now() - interval '7 seconds'),
  ('flood-response-awaz-cds', 'Flood Response Activities',
   (SELECT id FROM project_category WHERE slug = 'community'),
   (SELECT id FROM program WHERE slug = 'humanitarian-health-and-social-protection'),
   'AWAZ CDS-supported relief, medical and recovery activities in Umerkot (2022–2023).',
   '<p><strong>Partner:</strong> AWAZ CDS</p><p><strong>Reported period:</strong> 2022–2023</p><p><strong>Location:</strong> Umerkot.</p><p>The profile describes flood response, relief, medical support and recovery activities. Household totals are omitted pending verification.</p>',
   'Umerkot', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'Flood Response | SDDO Projects', 'AWAZ CDS-supported flood relief and recovery work in Umerkot.', now() - interval '8 seconds'),
  ('middle-high-school-program-sef', 'Middle/High School Program (SMHSP)',
   (SELECT id FROM project_category WHERE slug = 'learning-materials'),
   (SELECT id FROM program WHERE slug = 'inclusive-education-and-school-management'),
   'SEF-supported school programme at Shining Star School, Umerkot (2015–2018).',
   '<p><strong>Partner:</strong> Sindh Education Foundation (SEF)</p><p><strong>Reported period:</strong> 2015–2018</p><p><strong>Location:</strong> Shining Star School, Umerkot.</p><p>The profile lists this as a completed school-support project. Student totals are omitted pending verification.</p>',
   'Umerkot', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'SMHSP | SDDO Projects', 'SEF-supported middle and high school programme in Umerkot.', now() - interval '9 seconds'),
  ('bbsydp-youth-development', 'Youth Development Program (BBSYDP)',
   (SELECT id FROM project_category WHERE slug = 'skills-livelihoods'),
   (SELECT id FROM program WHERE slug = 'tvet-youth-development-and-livelihoods'),
   'Vocational-skills initiative listed for 2018 with the Sindh Skill Development Institute.',
   '<p><strong>Partner listed in the profile:</strong> Sindh Skill Development Institute</p><p><strong>Reported year:</strong> 2018</p><p>The profile lists this under SDDO’s TVET-sector activities. Seat and trade totals are omitted pending verification.</p>',
   'Sindh', 'COMPLETED', 'PUBLISHED', NULL, NULL, NULL, NULL, NULL, FALSE,
   'BBSYDP | SDDO Projects', 'Youth vocational-skills initiative listed in SDDO’s profile.', now() - interval '10 seconds')
ON CONFLICT (slug) WHERE deleted_at IS NULL
DO UPDATE SET
  title = EXCLUDED.title,
  category_id = EXCLUDED.category_id,
  program_id = EXCLUDED.program_id,
  short_description = EXCLUDED.short_description,
  description_html = EXCLUDED.description_html,
  location = EXCLUDED.location,
  status = EXCLUDED.status,
  publish_status = 'PUBLISHED',
  start_date = NULL,
  end_date = NULL,
  budget_amount = NULL,
  spent_amount = NULL,
  beneficiary_count = NULL,
  featured = EXCLUDED.featured,
  seo_title = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description,
  published_at = EXCLUDED.published_at,
  updated_at = now();
