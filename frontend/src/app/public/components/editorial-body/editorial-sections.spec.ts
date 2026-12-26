import { describe, expect, it } from 'vitest';
import { editorialSections } from './editorial-sections';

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

  it('renders no sections for an empty CMS value', () => {
    expect(editorialSections(null)).toEqual([]);
    expect(editorialSections('  ')).toEqual([]);
  });
});
