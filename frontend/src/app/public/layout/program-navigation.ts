import { NavItem, Program } from '../../core/models/content.models';

/** Derive programme children from the published API without changing CMS-authored entries. */
export function withProgrammeLinks(items: NavItem[], programs: Program[]): NavItem[] {
  const attach = (item: NavItem): NavItem => {
    const hasProgrammeEntry = item.children.some(child => child.url === '/programs' && child.visible);
    const children = item.children.filter(child => child.visible && (!child.url.startsWith('/programs/') || programs.some(p => child.url === '/programs/' + p.slug))).map(child => attach(child));
    if (item.url !== '/programs' || hasProgrammeEntry) return {...item, children};
    const urls = new Set(children.map(child => child.url));
    const generated: NavItem[] = programs.filter(p => !urls.has('/programs/' + p.slug)).map((p, index) => ({
      id: -p.id, location: item.location, parentId: item.id,
      label: p.title, url: '/programs/' + p.slug, sortOrder: index,
      visible: true, openNewTab: false, children: [],
    }));
    return {...item, children: [...children, ...generated]};
  };
  return items.filter(item=>item.visible).map(item=>attach(item));
}
