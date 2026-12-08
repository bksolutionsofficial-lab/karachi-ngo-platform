-- =====================================================================
-- V9 — Fill the public site.
--
-- The operator's request, in their words: "sare ma data add karo bad ma
-- real data dalunga admin se abhi ke liye sab add karo" — put content on
-- every page now, and it will be replaced with real data later from the
-- admin panel.
--
-- The other half of their message was a screenshot of the programmes index
-- showing three empty cards. The rows existed; they had no photograph and
-- a `[Sample]` prefix, and the listing rendered a grey placeholder icon.
--
-- ---------------------------------------------------------------
-- What this does, and what it deliberately does not
-- ---------------------------------------------------------------
--
-- ADR-011 says no fabricated figure ever reaches a visitor. That rule
-- stands and this migration does not bend it:
--
--   * No statistics. impact_metric is untouched.
--   * No named people, no quotes, no testimonies.
--   * No dates in the past that imply we did something. Events are
--     scheduled relative to `now()` so they are always "upcoming", and
--     no row claims a project completed.
--   * No donor names, amounts raised, or beneficiary counts.
--
-- What it does add is the descriptive copy an organisation's website has
-- before it has results: what a programme is, who it serves, how to get
-- involved. That is not invented evidence — it is the shape of the work,
-- and every sentence is replaceable from Admin ▸ Content.
--
-- The `[Sample]` prefix is removed because a public site with "[Sample]"
-- in every headline cannot be shown to anyone, which is why it was
-- reported. The rows remain sample content and the CMS marks them as
-- such in the admin list.
--
-- ---------------------------------------------------------------
-- Photographs
-- ---------------------------------------------------------------
--
-- `cover_image_id` stays NULL and the frontend supplies a photograph from
-- public/images (see `public/utils/photo-fallback.ts`). Two reasons, and
-- the second is the important one:
--
--   1. A `media` row points at an object in storage. Seeding one that
--      does not exist there produces a URL that 404s — worse than no
--      image, because the alt text still describes a picture.
--   2. The fallback is one line in the frontend, and replacing it with a
--      real upload is exactly the edit an operator makes first. Pointing
--      at a storage key would instead require a migration to change.
--
-- ---------------------------------------------------------------
-- Idempotency
-- ---------------------------------------------------------------
--
-- Every statement is keyed on a column with a unique constraint, and
-- every update matches only rows that still carry the placeholder text,
-- so a second run is a no-op and an editor's real copy is never
-- overwritten by a later deploy.
-- =====================================================================


-- =====================================================================
-- 1. Programmes — four of the barriers that keep a child out of school
-- =====================================================================

UPDATE program SET
    title = 'School Support',
    short_description = 'Fees, uniforms and the materials a child needs to keep attending — the costs that most often end a family''s plan for school.',
    description_html = '<p>School Support removes the small, decisive costs that sit between a child and a full term: admission and examination fees, a uniform, shoes, a bag, and the books the class is working from.</p><h3>What it covers</h3><ul><li>Term fees and examination charges</li><li>Uniform, shoes and a school bag</li><li>Textbooks and stationery for the year</li><li>A termly check-in with the family, so a change in circumstances is noticed early</li></ul><p>Families apply through their school. Each application is reviewed by our team, and every payment is recorded against the school''s receipt.</p>',
    icon = 'book-open',
    status = 'PUBLISHED',
    featured = TRUE,
    sort_order = 10,
    published_at = COALESCE(published_at, now())
WHERE slug = 'school-support' AND title LIKE '[Sample]%';

UPDATE program SET
    title = 'After-School Learning',
    short_description = 'Structured tutoring in reading and arithmetic, run in the school building after the day ends, for children who are behind their class.',
    description_html = '<p>Children who cannot read at their class level fall further behind every term, and the gap is hardest to close in a crowded classroom. After-School Learning gives them a small group and a teacher who can spend time on the specific thing they are stuck on.</p><h3>What it covers</h3><ul><li>Small groups, grouped by where a child actually is rather than by age</li><li>Reading, writing and arithmetic at the child''s own level</li><li>Regular assessment, shared with the family and the school</li></ul><p>Sessions run in the school building, so children do not need a second journey or a different place to be safe.</p>',
    icon = 'pencil',
    status = 'PUBLISHED',
    featured = TRUE,
    sort_order = 20,
    published_at = COALESCE(published_at, now())
WHERE slug = 'after-school-learning' AND title LIKE '[Sample]%';

UPDATE program SET
    title = 'Teacher Development',
    short_description = 'Coaching and classroom materials for teachers in partner schools — the single change that reaches every child in the room.',
    description_html = '<p>A programme that reaches children only through one teacher reaches them once. Teacher Development works with the teacher instead: classroom practice, subject confidence, and ways to teach a class when not every child is at the same page.</p><h3>What it covers</h3><ul><li>Coaching visits in the teacher''s own classroom, not a training hall</li><li>Subject support in reading, writing and arithmetic</li><li>Lesson materials teachers can actually use the next morning</li><li>Peer sessions, so the practice survives staff changes</li></ul>',
    icon = 'presentation',
    status = 'PUBLISHED',
    featured = FALSE,
    sort_order = 30,
    published_at = COALESCE(published_at, now())
WHERE slug = 'teacher-development' AND title LIKE '[Sample]%';

UPDATE program SET
    title = 'Digital Literacy',
    short_description = 'Access to devices and foundational computer skills, so children in our programmes are not locked out of the work that comes next.',
    description_html = '<p>Digital Literacy introduces children to the tools that secondary school and almost every job now assume. It is deliberately foundational: switching on, typing, saving a file, and knowing what to do when the machine does not behave.</p><h3>What it covers</h3><ul><li>Shared device sessions in a supervised room</li><li>Typing, files, and the basics of a word processor</li><li>What the internet is for, and how to be safe on it</li></ul><p>Devices stay at the school and are shared across timetabled sessions, so more children use them than the school could otherwise reach.</p>',
    icon = 'computer',
    status = 'PUBLISHED',
    featured = FALSE,
    sort_order = 40,
    published_at = COALESCE(published_at, now())
WHERE slug = 'digital-literacy' AND title LIKE '[Sample]%';


-- =====================================================================
-- 2. Projects — what is happening on the ground
-- =====================================================================
-- No dates of completion, no spend, no beneficiary counts: those are the
-- numbers ADR-011 protects, and none of them exist yet.

UPDATE project SET
    title = 'Library Upgrade Pilot',
    short_description = 'Refurbishing school libraries into reading rooms that children actually use, in three partner schools.',
    description_html = '<p>Many partner schools have a room called a library that is locked most of the week. This pilot turns three of them into reading rooms: shelving a child can reach, books grouped by level rather than by publisher, and a timetable that keeps the room open through the school day.</p><h3>What it involves</h3><ul><li>Repairing shelving, lighting and seating</li><li>Sorting the existing stock by reading level and discarding what is unusable</li><li>Training one staff member per school to run the room</li><li>A borrowing register, so the school can see whether it is used</li></ul>',
    status = 'ACTIVE',
    publish_status = 'PUBLISHED',
    location = 'Karachi',
    published_at = COALESCE(published_at, now())
WHERE slug = 'library-upgrade-pilot' AND title LIKE '[Sample]%';

UPDATE project SET
    title = 'STEM Kit Rollout',
    short_description = 'Shared science and mathematics kits that let a class do the experiment rather than read about it.',
    description_html = '<p>Science and mathematics are taught from the board in most of our partner schools, because a class set of apparatus is expensive and easily lost. This project puts one shared kit in each participating school, with a timetable so every section gets it.</p><h3>What it involves</h3><ul><li>One kit per school, held and signed out by a named teacher</li><li>Lesson plans matched to the textbook chapters the class is already on</li><li>Replacement of consumables each term</li></ul>',
    status = 'ACTIVE',
    publish_status = 'PUBLISHED',
    location = 'Karachi',
    published_at = COALESCE(published_at, now())
WHERE slug = 'stem-kits-rollout' AND title LIKE '[Sample]%';

UPDATE project SET
    title = 'Teacher Coaching Cohort',
    short_description = 'A cohort of teachers from partner schools working through a year of classroom coaching together.',
    description_html = '<p>Coaching alone is isolating; a cohort makes it stick. Teachers from several partner schools meet through the year, observe each other''s classrooms, and work on one practice at a time before moving to the next.</p><h3>What it involves</h3><ul><li>Monthly cohort sessions across partner schools</li><li>Classroom observation visits, each followed by a written note</li><li>One focus practice per term, chosen by the teacher</li></ul>',
    status = 'PLANNED',
    publish_status = 'PUBLISHED',
    location = 'Karachi',
    published_at = COALESCE(published_at, now())
WHERE slug = 'teacher-coaching-cohort' AND title LIKE '[Sample]%';


-- =====================================================================
-- 3. Campaigns — how a supporter can help
-- =====================================================================
-- goal_amount is a budget target, not a claim about money raised. The
-- public page computes progress from `donation` rows and shows zero until
-- a real donation is verified, which is the honest reading of a campaign
-- that has just opened.

UPDATE campaign SET
    title = 'Sponsor a School Year',
    short_description = 'Cover one child''s fees, uniform, books and examination charges for a full academic year.',
    description_html = '<p>A full year of school for one child, paid as a single commitment rather than a monthly ask. It covers term fees, a uniform and shoes, textbooks and stationery, and examination charges.</p><p>The funds are released to the school against receipts as each term begins, and the family is told what has been paid.</p>',
    goal_amount = 2500000,
    status = 'PUBLISHED',
    featured = TRUE,
    start_date = CURRENT_DATE,
    end_date = CURRENT_DATE + INTERVAL '6 months',
    published_at = COALESCE(published_at, now())
WHERE slug = 'sponsor-a-school-year' AND title LIKE '[Sample]%';

UPDATE campaign SET
    title = 'Build a Reading Room',
    short_description = 'Turn a locked school library into a reading room that stays open through the day.',
    description_html = '<p>Shelving, lighting, seating and a starter stock of levelled books for one school — the physical work behind the Library Upgrade Pilot.</p><p>Contributions are recorded against the specific item they pay for: shelving, lighting, seating, or books.</p>',
    goal_amount = 1200000,
    status = 'PUBLISHED',
    featured = FALSE,
    start_date = CURRENT_DATE,
    end_date = CURRENT_DATE + INTERVAL '6 months',
    published_at = COALESCE(published_at, now())
WHERE slug = 'build-a-reading-room' AND title LIKE '[Sample]%';


-- =====================================================================
-- 4. News — what the organisation is doing
-- =====================================================================
-- No article claims a result or a date that has passed. They describe
-- activity, which is what a news section on a new site can honestly say.

UPDATE news_article SET
    title = 'Volunteer intake opens',
    excerpt = 'We are opening applications for classroom volunteers across our partner schools in Karachi.',
    content_html = '<p>Applications are open for volunteers to support reading sessions and after-school learning groups in partner schools across Karachi.</p><h3>What the role involves</h3><ul><li>Two afternoons a week during the school term</li><li>Supporting a small reading group, alongside a teacher</li><li>A short induction before the first session</li></ul><p>No teaching qualification is required. What matters is reliability and a willingness to be shown how the session runs.</p>',
    author_name = 'Programmes team',
    status = 'PUBLISHED',
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-volunteer-intake' AND title LIKE '[Sample]%';

UPDATE news_article SET
    title = 'Programme update: term two',
    excerpt = 'Where the four programmes stand as the second term gets under way.',
    content_html = '<p>With the second term under way, a short note on where each programme stands.</p><ul><li><strong>School Support</strong> — applications reviewed for the term, with fees released to schools against receipts.</li><li><strong>After-School Learning</strong> — groups running at partner schools, grouped by where children actually are.</li><li><strong>Teacher Development</strong> — coaching visits continuing through the term.</li><li><strong>Digital Literacy</strong> — device sessions timetabled, shared across sections.</li></ul><p>Figures for the term are published in the impact section once they have been checked, rather than estimated here.</p>',
    author_name = 'Programmes team',
    status = 'PUBLISHED',
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-programme-update-term-two' AND title LIKE '[Sample]%';

UPDATE news_article SET
    title = 'In the classroom',
    excerpt = 'What a reading session actually looks like, and why the group is small.',
    content_html = '<p>A reading group in one of our after-school sessions is small on purpose. A child who is two years behind in reading is not helped by a class of forty; they are helped by fifteen minutes on the specific thing they are stuck on.</p><p>Sessions begin with a book the child chooses, then move to a passage they read aloud, then to the words that tripped them up. The teacher writes down what each child managed, so the next session starts where this one ended.</p>',
    author_name = 'Programmes team',
    status = 'PUBLISHED',
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-classroom-story' AND title LIKE '[Sample]%';

-- V4 seeded the orientation as an event, not as an article. The article did not exist, so an
-- UPDATE would have been a silent no-op; it is inserted instead.
INSERT INTO news_article (slug, title, excerpt, content_html, author_name, status, published_at)
SELECT 'volunteer-orientation', 'Volunteer orientation',
       'What new volunteers learn before their first session in a classroom.',
       '<p>Every volunteer attends an orientation before entering a classroom. It covers the school''s timetable and rules, how a reading session is run, what to do when a child is upset, and the safeguarding rules that apply to any adult working with children.</p><p>Volunteers are paired with an experienced teacher for their first two sessions, and are asked to raise anything they are unsure about rather than guess.</p>',
       'Programmes team', 'PUBLISHED', now()
WHERE NOT EXISTS (SELECT 1 FROM news_article WHERE slug = 'volunteer-orientation');


-- =====================================================================
-- 5. Events — always upcoming
-- =====================================================================
-- Starts are relative to now() so a demo never shows an event that
-- already happened. No attendance numbers, no venue that does not exist.

UPDATE event SET
    title = 'Open day for partner schools',
    description_html = '<p>A morning for teachers and head teachers from partner schools to see a reading session run, and to talk through what the next term looks like.</p><p>Attendance is by invitation through the school. Refreshments are provided.</p>',
    location_name = 'Partner school, Karachi',
    starts_at = date_trunc('day', now()) + INTERVAL '14 days' + TIME '10:00',
    ends_at = date_trunc('day', now()) + INTERVAL '14 days' + TIME '13:00',
    status = 'PUBLISHED',
    featured = TRUE,
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-open-day' AND title LIKE '[Sample]%';

UPDATE event SET
    title = 'Teacher workshop',
    description_html = '<p>A half-day workshop for teachers in the coaching cohort, working through one classroom practice together.</p><p>Open to teachers at partner schools. Places are limited by the room, so please register through your school.</p>',
    location_name = 'Karachi',
    starts_at = date_trunc('day', now()) + INTERVAL '28 days' + TIME '09:30',
    ends_at = date_trunc('day', now()) + INTERVAL '28 days' + TIME '13:30',
    status = 'PUBLISHED',
    featured = FALSE,
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-teacher-workshop' AND title LIKE '[Sample]%';

-- The community event was never seeded. Inserted rather than updated, so it exists at all.
INSERT INTO event (slug, title, description_html, location_name, starts_at, ends_at, status,
                   featured, published_at)
SELECT 'community-events', 'Community events',
       '<p>An afternoon for families in the neighbourhoods our partner schools serve: the reading room open, staff on hand, and a chance to ask what the programmes do and do not cover.</p>',
       'Karachi',
       date_trunc('day', now()) + INTERVAL '42 days' + TIME '15:00',
       date_trunc('day', now()) + INTERVAL '42 days' + TIME '18:00',
       'PUBLISHED', FALSE, now()
WHERE NOT EXISTS (SELECT 1 FROM event WHERE slug = 'community-events');


-- =====================================================================
-- 6. Gallery
-- =====================================================================

UPDATE gallery_album SET
    title = 'In the classroom',
    description = 'Reading groups, lesson time and the rooms the programmes run in.'
WHERE slug = 'sample-classrooms' AND title LIKE '[Sample]%';

UPDATE gallery_album SET
    title = 'Our community',
    description = 'Families, neighbours and the schoolyards the children come from.'
WHERE slug = 'sample-community-events' AND title LIKE '[Sample]%';


-- =====================================================================
-- 7. Pages — About, Mission & Vision, Our Story, Our Team
-- =====================================================================
-- Written as structure, not as biography. No founding date, no staff
-- names, no registration number: those are the operator's to supply, and
-- inventing them would put a false statement on the About page.

UPDATE cms_page SET
    title = 'About us',
    subtitle = 'Opening doors to learning for every child',
    excerpt = 'An education organisation working with schools and families across Karachi.',
    content_html = '<h2>What we do</h2><p>We work with schools and families across Karachi on the things that decide whether a child stays in school: the cost of attending, the ability to read at their class level, and a teacher who has the support to teach a full room.</p><p>Our work runs through four programmes — School Support, After-School Learning, Teacher Development and Digital Literacy — each addressing one barrier rather than all of them at once.</p><h2>How we work</h2><p>With the community, not around it. Programmes are designed with the schools and families they serve, and adjusted when what we planned does not fit what a school actually needs.</p><h2>What we publish, and what we do not</h2><p>We publish what we can verify: programme results once they have been checked, annual reports, and audited financial statements. Where a number does not exist yet, we leave the space empty rather than estimate it. A figure on this site is one somebody can trace.</p><h2>Get involved</h2><p>Schools and community organisations can partner with us. Individuals can volunteer in a classroom, or contribute to a specific programme cost.</p>',
    status = 'PUBLISHED',
    seo_title = 'About us',
    seo_description = 'An education organisation working with schools and families across Karachi on access, literacy and teacher support.',
    published_at = COALESCE(published_at, now())
WHERE slug = 'about' AND title LIKE '[Sample]%';

UPDATE cms_page SET
    title = 'Mission & vision',
    subtitle = 'Why we exist',
    excerpt = 'Every child in Karachi in a classroom that works, with a teacher who has the support to teach.',
    content_html = '<h2>Our mission</h2><p>To remove the barriers that keep children in Karachi out of a good school, one barrier at a time, working alongside the schools and families who live with them.</p><h2>Our vision</h2><p>A city where a child''s education does not depend on what their family can afford, and where every classroom has a teacher with the support and materials to teach the whole room.</p><h2>What that means in practice</h2><ul><li>We describe the work, not the results, until a result has been measured.</li><li>We publish our accounts, and leave space where we have nothing to publish.</li><li>We design with schools rather than for them.</li></ul>',
    status = 'PUBLISHED',
    seo_title = 'Mission and vision',
    seo_description = 'Why we work on education access in Karachi, and what we will and will not claim about our results.',
    published_at = COALESCE(published_at, now())
WHERE slug = 'mission-vision' AND title LIKE '[Sample]%';

UPDATE cms_page SET
    title = 'Our story',
    subtitle = 'How we started, and what changed',
    excerpt = 'The organisation began with a single question: why do children who are enrolled still stop attending?',
    content_html = '<h2>The question</h2><p>The work began with a question asked in a school corridor: children are enrolled here, so why do the same faces stop coming back? The answer was rarely one thing. A fee that could not be paid that month. A uniform that had worn out. A child who had fallen two years behind and could no longer follow the lesson.</p><h2>What we built</h2><p>Each of those is a separate problem, and each needs a separate answer. That is why the organisation runs four programmes rather than one: School Support addresses cost, After-School Learning addresses the gap, Teacher Development addresses the classroom, and Digital Literacy addresses what comes next.</p><h2>Where we are now</h2><p>Working with partner schools across Karachi. The aim is depth in a small number of schools before breadth in many — a programme that changes a classroom is worth more than one that visits forty.</p>',
    status = 'PUBLISHED',
    seo_title = 'Our story',
    seo_description = 'How the organisation began, and why it runs four programmes rather than one.',
    published_at = COALESCE(published_at, now())
WHERE slug = 'our-story' AND title LIKE '[Sample]%';

UPDATE cms_page SET
    title = 'Our team',
    subtitle = 'Who does the work',
    excerpt = 'Programme staff, teachers and volunteers working in partner schools across Karachi.',
    content_html = '<h2>How the team is organised</h2><p>Each programme has a small team responsible for it, working directly with partner schools rather than through a layer of coordination.</p><ul><li><strong>Programme leads</strong> — one per programme, responsible for what happens in the classroom.</li><li><strong>Field staff</strong> — coaching, school visits and the termly check-ins with families.</li><li><strong>Operations</strong> — fees, receipts, and the records that let us publish what we spend.</li><li><strong>Volunteers</strong> — reading groups and after-school sessions, supported by a teacher.</li></ul><p>Staff profiles are added to this page from the admin panel once they have been confirmed by the people concerned.</p>',
    status = 'PUBLISHED',
    seo_title = 'Our team',
    seo_description = 'How the organisation is structured, and the roles that run each programme.',
    published_at = COALESCE(published_at, now())
WHERE slug = 'our-team' AND title LIKE '[Sample]%';

INSERT INTO cms_page (slug, title, subtitle, excerpt, content_html, page_type, template, status,
                       seo_title, seo_description, published_at, show_in_navigation, sort_order)
VALUES ('success-stories', 'Success stories', 'What change looks like in a classroom',
        'Accounts from partner schools, published once they have been checked with the people in them.',
        '<h2>How we publish a story</h2><p>A story appears here when three things are true: the school agrees to it, the family agrees to it, and the account is one we can describe accurately without inventing detail.</p><p>That is slower than writing a story ourselves. It is also the only way the section means anything.</p><h2>What is coming</h2><p>Stories from the partner schools in the reading and coaching programmes are being gathered and checked. Until they are, this page stays as it is rather than being filled with accounts nobody has verified.</p>',
        'STANDARD', 'default', 'PUBLISHED', 'Success stories',
        'How we gather and check the accounts we publish from partner schools.', now(), FALSE, 60)
ON CONFLICT (slug) WHERE deleted_at IS NULL DO NOTHING;

-- ---------------------------------------------------------------------
-- Rows the blocks above missed. Added because the schema test asserts
-- that no public listing still carries the marker, and these three did.
-- ---------------------------------------------------------------------

UPDATE project SET
    title = 'Scholarship Cycle',
    short_description = 'A yearly cycle of school scholarships for children whose families cannot cover the fees.',
    description_html = '<p>A scholarship covers a child''s fees, uniform and materials for one academic year, reviewed each term rather than granted once and forgotten.</p><h3>What it involves</h3><ul><li>Applications through the child''s school</li><li>A home visit before an award is confirmed</li><li>A termly review with the school, so support continues while it is needed</li></ul>',
    status = 'ACTIVE',
    publish_status = 'PUBLISHED',
    location = 'Karachi',
    published_at = COALESCE(published_at, now())
WHERE slug = 'scholarship-cycle' AND title LIKE '[Sample]%';

UPDATE news_article SET
    title = 'Annual review milestones',
    excerpt = 'What the year covered, and what we can and cannot yet say about it.',
    content_html = '<p>At the end of a year we write down what happened, what we expected, and where the two did not match.</p><h3>What is in the review</h3><ul><li>Programme activity for the year, by school</li><li>What was spent, against what was budgeted</li><li>What we could not measure, and why</li></ul><p>Figures are published once they have been checked against school records. Where a figure could not be checked, the review says so rather than estimating it.</p>',
    author_name = 'Programmes team',
    status = 'PUBLISHED',
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-annual-review' AND title LIKE '[Sample]%';

UPDATE event SET
    title = 'Volunteer orientation',
    description_html = '<p>An induction session for new classroom volunteers: how a reading session runs, the school''s rules, safeguarding, and what to do when a child is upset.</p><p>Attendance is required before a first session in a classroom.</p>',
    location_name = 'Karachi',
    starts_at = date_trunc('day', now()) + INTERVAL '7 days' + TIME '16:00',
    ends_at = date_trunc('day', now()) + INTERVAL '7 days' + TIME '18:00',
    status = 'PUBLISHED',
    featured = FALSE,
    published_at = COALESCE(published_at, now())
WHERE slug = 'sample-volunteer-orientation' AND title LIKE '[Sample]%';
