export interface EditorialBlock {
  html: string;
  items: string[];
}

export interface EditorialSection {
  heading: string;
  id: string | null;
  blocks: EditorialBlock[];
}

/**
 * Promote top-level H2/H3 headings and simple unordered lists into presentation structure.
 * Other CMS markup remains intact and is sanitized by Angular at render time.
 */
export function editorialSections(content: string | null | undefined): EditorialSection[] {
  if (!content?.trim()) return [];
  const template = document.createElement('template');
  template.innerHTML = content;
  const sections: EditorialSection[] = [];
  let heading = '';
  let id: string | null = null;
  let blocks: EditorialBlock[] = [];
  let wrapper = document.createElement('div');

  const flushText = () => {
    if (wrapper.innerHTML.trim()) blocks.push({ html: wrapper.innerHTML, items: [] });
    wrapper = document.createElement('div');
  };
  const flushSection = () => {
    flushText();
    if (heading || blocks.length) sections.push({ heading, id, blocks });
    blocks = [];
  };

  for (const node of Array.from(template.content.childNodes)) {
    if (node instanceof HTMLElement && (node.tagName === 'H2' || node.tagName === 'H3')) {
      flushSection();
      heading = node.textContent?.trim() ?? '';
      id = node.id || null;
    } else if (
      node instanceof HTMLElement &&
      node.tagName === 'UL' &&
      node.children.length > 0 &&
      Array.from(node.children).every(
        (item) => item.tagName === 'LI' && !item.querySelector('ul, ol, table, img, figure'),
      )
    ) {
      flushText();
      blocks.push({ html: '', items: Array.from(node.children).map((item) => item.innerHTML) });
    } else {
      wrapper.append(node.cloneNode(true));
    }
  }
  flushSection();
  return sections;
}
