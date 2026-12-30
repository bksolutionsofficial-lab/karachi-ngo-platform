-- Replace the previous profile-based board list with the final client-supplied roster.
-- Only names and designations belong in public CMS content. Preserve other page sections
-- and revision history; do not edit previously applied Flyway migrations.
WITH roster AS (
    SELECT $board$<h2>Board of Directors and leadership</h2><ul><li><strong>Gul Hassan</strong> — Chairman</li><li><strong>Akram Ali</strong> — Finance Secretary</li><li><strong>Asghar Ali</strong> — General Secretary</li><li><strong>Colonel DR Abdul Hafeez</strong> — Member</li><li><strong>Dr Amin Khwaja</strong> — Member</li><li><strong>Pro. Mithan Bhutto</strong> — Member</li><li><strong>Dr Anila Gopang</strong> — Member</li><li><strong>Abdul Razzaqe Bhutto</strong> — Member</li></ul>$board$ AS html,
           $board$<ul><li><strong>Gul Hassan</strong> — Chairman / President, as listed in the organizational profile.</li><li><strong>Akram Ali</strong> — Finance Secretary.</li><li><strong>Colonel Dr Abdul Hafeez</strong> — Board member.</li><li><strong>Dr Waqar Jalil</strong> — Board member.</li><li><strong>Prof. Najma Bhutto</strong> — Board member.</li><li><strong>Abdul Razzaque Bhutto</strong> — Board member, as listed in the updated profile.</li><li><strong>Dr Anila Gopang</strong> — Programme Advisor; the exact current governing-body designation requires confirmation.</li></ul>$board$ AS previous_list
), replacements AS (
    SELECT 'about' AS slug,
           '<h2>Board of Directors and leadership</h2><p>Names and roles are reproduced from the organizational profile. The latest governing-body resolution should be used for formal verification.</p>' || previous_list AS old_html,
           html AS new_html
    FROM roster
    UNION ALL
    SELECT 'our-team',
           '<h2>Board of Directors and leadership</h2><p>The organizational profile lists the following names and roles; current governing-body records should be used for formal verification.</p>' || previous_list,
           html
    FROM roster
), changes AS (
    SELECT p.id, p.title, p.content_html AS original_html,
           replace(p.content_html, r.old_html, r.new_html) AS updated_html
    FROM cms_page p
    JOIN replacements r ON r.slug = p.slug
    WHERE p.deleted_at IS NULL
      AND strpos(p.content_html, r.old_html) > 0
), revisions AS (
    INSERT INTO page_revision (page_id, title, content_html)
    SELECT id, title, original_html FROM changes
    RETURNING page_id
)
UPDATE cms_page p
SET content_html = c.updated_html,
    updated_at = now()
FROM changes c
JOIN revisions r ON r.page_id = c.id
WHERE p.id = c.id;
