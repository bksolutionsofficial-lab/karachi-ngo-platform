-- Group the shipped header links into the approved information architecture.
-- Only untouched seed labels/routes are moved; operator-renamed links are preserved.
INSERT INTO navigation_item (location, label, url, sort_order)
SELECT 'HEADER', group_label, group_url, group_order
  FROM (VALUES
    ('Our Work', '/programs', 30),
    ('Our Impact', '/impact', 40),
    ('News & Events', '/news', 50),
    ('Get Involved', '/volunteer', 60)
  ) AS groups(group_label, group_url, group_order)
 WHERE NOT EXISTS (
   SELECT 1
     FROM navigation_item existing
    WHERE existing.location = 'HEADER'
      AND existing.parent_id IS NULL
      AND existing.label = groups.group_label
 );

UPDATE navigation_item
   SET label = 'About Us', sort_order = 20
 WHERE location = 'HEADER'
   AND parent_id IS NULL
   AND label = 'About'
   AND url = '/about';

-- The legacy Get Involved item already exists as a top-level Volunteer link.
-- Reuse it as the group and add Volunteer as a child rather than self-parenting it.
UPDATE navigation_item
   SET url = '/donation-information', sort_order = 60
 WHERE location = 'HEADER'
   AND parent_id IS NULL
   AND label = 'Get Involved'
   AND url = '/volunteer';

UPDATE navigation_item child
   SET parent_id = parent.id,
       sort_order = CASE child.url
         WHEN '/programs' THEN 10
         WHEN '/projects' THEN 20
         WHEN '/campaigns' THEN 30
         WHEN '/news' THEN 10
         WHEN '/events' THEN 20
         WHEN '/contact' THEN 30
         ELSE child.sort_order
       END,
       label = CASE
         WHEN child.url = '/programs' THEN 'Programmes'
         ELSE child.label
       END
  FROM navigation_item parent
 WHERE child.location = 'HEADER'
   AND child.parent_id IS NULL
   AND parent.location = 'HEADER'
   AND parent.parent_id IS NULL
   AND (
     (child.url IN ('/programs', '/projects', '/campaigns') AND parent.label = 'Our Work') OR
     (child.url IN ('/news', '/events') AND parent.label = 'News & Events') OR
     (child.url = '/contact' AND parent.label = 'Get Involved')
   )
   AND child.label IN ('Programs', 'Projects', 'Campaigns', 'News', 'Events', 'Contact');

INSERT INTO navigation_item (location, parent_id, label, url, sort_order)
SELECT 'HEADER', parent.id, 'Volunteer', '/volunteer', 10
  FROM navigation_item parent
 WHERE parent.location = 'HEADER'
   AND parent.parent_id IS NULL
   AND parent.label = 'Get Involved'
   AND NOT EXISTS (
     SELECT 1
       FROM navigation_item existing
      WHERE existing.location = 'HEADER'
        AND existing.url = '/volunteer'
   );

-- Add only the two report links when they are not already present in the header CMS menu.
INSERT INTO navigation_item (location, parent_id, label, url, sort_order)
SELECT 'HEADER', parent.id, child.label, child.url, child.sort_order
  FROM navigation_item parent
 CROSS JOIN (VALUES
   ('Annual Reports', '/annual-reports', 10),
   ('Financial Transparency', '/financial-transparency', 20)
 ) AS child(label, url, sort_order)
 WHERE parent.location = 'HEADER'
   AND parent.parent_id IS NULL
   AND parent.label = 'Our Impact'
   AND NOT EXISTS (
     SELECT 1
       FROM navigation_item existing
      WHERE existing.location = 'HEADER'
        AND existing.url = child.url
   );

-- Partner is a real existing route and belongs in the Get Involved dropdown.
INSERT INTO navigation_item (location, parent_id, label, url, sort_order)
SELECT 'HEADER', parent.id, 'Partner', '/partner', 20
  FROM navigation_item parent
 WHERE parent.location = 'HEADER'
   AND parent.parent_id IS NULL
   AND parent.label = 'Get Involved'
   AND NOT EXISTS (
     SELECT 1
       FROM navigation_item existing
      WHERE existing.location = 'HEADER'
        AND existing.url = '/partner'
   );
