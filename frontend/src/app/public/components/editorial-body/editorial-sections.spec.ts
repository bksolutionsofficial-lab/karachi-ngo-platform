import { describe, expect, it } from 'vitest';
import { editorialSections, editorialCardIcon, editorialBoardMember } from './editorial-sections';

describe('editorialSections', () => {
  it('keeps CMS headings, leading content, list and following paragraphs in order', () => {
    const sections = editorialSections(
      '<p>Overview</p><h3 id="covers">What it covers</h3><ul><li><strong>Fees</strong></li><li>Books</li></ul><p>Apply through school.</p>',
    );
    expect(sections).toHaveLength(2);
    expect(sections[0].blocks[0].html).toContain('Overview');
    expect(sections[1].heading).toBe('What it covers');
    expect(sections[1].id).toBe('covers');
    expect(sections[1].blocks[0].items).toEqual(['<strong>Fees</strong>', 'Books']);
    expect(sections[1].blocks[1].html).toContain('Apply through school.');
  });

  it('keeps a nested or ordered list as rich content rather than flattening it', () => {
    const sections = editorialSections(
      '<h2>Steps</h2><ol><li>First<ul><li>Detail</li></ul></li></ol>',
    );
    expect(sections[0].blocks[0].items).toEqual([]);
    expect(sections[0].blocks[0].html).toContain('<ol>');
  });

  it('uses semantic icons only for recognized topic or location sections', () => {
    expect(editorialCardIcon('Our areas of work', '<strong>Education</strong> — Schools')).toBe(
      'book',
    );
    expect(editorialCardIcon('Our areas of work', '<strong>Climate resilience</strong>')).toBe(
      'compass',
    );
    expect(editorialCardIcon('Where we work', '<strong>Umerkot</strong>')).toBe('compass');
    expect(editorialCardIcon('Our areas of work', '<strong>Other topic</strong>')).toBeNull();
    expect(editorialCardIcon('Board of Directors', '<strong>Education</strong>')).toBeNull();
  });

  it('renders no sections for an empty CMS value', () => {
    expect(editorialSections(null)).toEqual([]);
    expect(editorialSections('  ')).toEqual([]);
  });
});

describe('editorialBoardMember', () => {
  it('separates the exact name and role, recognizing office-bearers', () => {
    expect(editorialBoardMember('<strong>Akram Ali</strong> — Finance Secretary')).toEqual({
      name: 'Akram Ali',
      role: 'Finance Secretary',
      officer: true,
    });
    expect(editorialBoardMember('<b>Dr Anila Gopang</b> — Member')).toEqual({
      name: 'Dr Anila Gopang',
      role: 'Member',
      officer: false,
    });
  });

  it('keeps rich markup and unstructured CMS entries on the original render path', () => {
    expect(
      editorialBoardMember('<strong>Person</strong> — <a href="/about">Advisor</a>'),
    ).toBeNull();
    expect(editorialBoardMember('Person — Member')).toBeNull();
    expect(editorialBoardMember('<strong>Person</strong>')).toBeNull();
  });
});
