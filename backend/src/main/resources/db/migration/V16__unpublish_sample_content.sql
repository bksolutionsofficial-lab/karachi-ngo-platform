-- Sample rows are useful in development, but they are not public organizational facts.
-- Keep them editable in the CMS while removing them from public queries until an editor
-- replaces the explicit [Sample] marker and republishes the record. This is deliberately
-- limited to shipped placeholder titles; operator-authored records are not changed.

UPDATE cms_page
   SET status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND status = 'PUBLISHED';

UPDATE program
   SET status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND status = 'PUBLISHED';

UPDATE project
   SET publish_status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND publish_status = 'PUBLISHED';

UPDATE campaign
   SET status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND status = 'PUBLISHED';

UPDATE news_article
   SET status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND status = 'PUBLISHED';

UPDATE event
   SET status = 'DRAFT', published_at = NULL
 WHERE title LIKE '[Sample]%'
   AND status = 'PUBLISHED';

-- Shipped homepage headlines are also placeholder copy, despite not all being marked
-- [Sample]. Disable only unchanged seed text so the site uses its neutral fallback until an
-- editor publishes approved copy. Any edited CMS content is preserved.
UPDATE homepage_section
   SET enabled = FALSE
 WHERE section_key = 'hero'
   AND section_type = 'HERO'
   AND title = 'Every child deserves a classroom that works'
   AND body = 'We work alongside communities across Karachi so that quality education is reachable — safe classrooms, trained teachers, and learning that starts where each child actually is.';

UPDATE homepage_section
   SET enabled = FALSE
 WHERE section_key = 'hero-2'
   AND section_type = 'HERO'
   AND title = 'A school within reach of every neighbourhood'
   AND body = 'Programmes in literacy, girls'' education and teacher training, designed with the communities they serve rather than for them.';

UPDATE homepage_section
   SET enabled = FALSE
 WHERE section_key = 'hero-3'
   AND section_type = 'HERO'
   AND title = 'A classroom is only as good as its teacher'
   AND body = 'We publish what we can verify and leave the rest blank. Programme results, annual reports and audited statements are open to anyone.';

UPDATE homepage_section
   SET enabled = FALSE
 WHERE section_key = 'impact-story'
   AND title = 'Learning is only real when it reaches the classroom'
   AND body = 'We publish programme results, annual reports and financial statements so supporters can judge our work on evidence.';
