import type { IconName } from '../../../shared/components/icon/icon.component';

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

/** Semantic icons for recognizable CMS section labels, never inferred factual content. */
export function editorialCardIcon(heading: string, item: string): IconName | null {
  if (/^(where we work|geographic presence|our locations)$/i.test(heading.trim())) return 'compass';
  if (!/^(our )?areas of work$/i.test(heading.trim())) return null;
  const template = document.createElement('template');
  template.innerHTML = item;
  const title =
    template.content.querySelector('strong, b')?.textContent?.trim().toLowerCase() ?? '';
  if (/education|school/.test(title)) return 'book';
  if (/skills|livelihood/.test(title)) return 'clipboard';
  if (/disability|inclusion/.test(title)) return 'users';
  if (/health|humanitarian/.test(title)) return 'heart';
  if (/climate|resilience/.test(title)) return 'compass';
  if (/research|governance/.test(title)) return 'chart';
  return null;
}

/** Recognize a simple CMS board entry without interpreting or discarding richer markup. */
export function editorialBoardMember(
  item: string,
): { name: string; role: string; officer: boolean } | null {
  const template = document.createElement('template');
  template.innerHTML = item;
  const nodes = Array.from(template.content.childNodes).filter(
    (node) => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim(),
  );
  const first = nodes[0];
  if (
    !(first instanceof HTMLElement) ||
    !['STRONG', 'B'].includes(first.tagName) ||
    first.children.length ||
    nodes.slice(1).some((node) => node.nodeType !== Node.TEXT_NODE)
  ) {
    return null;
  }
  const name = first.textContent?.trim() ?? '';
  const tail = nodes
    .slice(1)
    .map((node) => node.textContent ?? '')
    .join('')
    .trim();
  const role = tail.match(/^[—–-]\s+(.+)$/u)?.[1]?.trim() ?? '';
  if (!name || !role) return null;
  return {
    name,
    role,
    officer: /^(chairman|finance secretary|general secretary)$/i.test(role),
  };
}
