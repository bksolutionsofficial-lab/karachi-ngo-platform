import { describe, expect, it } from 'vitest';
import { NavItem, Program } from '../../core/models/content.models';
import { withProgrammeLinks } from './program-navigation';
const nav = (id: number, url: string, children: NavItem[] = [], visible = true): NavItem => ({
  id, url, label: url, children, visible, parentId: null, location: 'HEADER', sortOrder: id, openNewTab: false,
});
const programmes = [{id: 5, slug: 'education', title: 'Education'}, {id: 6, slug: 'skills', title: 'Skills'}] as Program[];
describe('dynamic published programmes navigation', () => {
  it('adds a flyout below the programme listing within Our Work without changing other entries', () => {
    const source = [nav(1, '/programs', [nav(2,'/programs'), nav(3,'/projects')])];
    const result = withProgrammeLinks(source, programmes);
    expect(result[0].children.length).toBe(2);
    expect(result[0].children[0].children.map(x=>x.url)).toEqual(['/programs/education','/programs/skills']);
    expect(result[0].children[1].children).toEqual([]);
    expect(source[0].children[0].children).toEqual([]);
  });
  it('supports direct programmes navigation and removes hidden/unpublished links without duplicates', () => {
    const source = [nav(1,'/programs',[nav(2,'/programs/education'),nav(3,'/programs/archived'),nav(4,'/hidden',[],false)])];
    expect(withProgrammeLinks(source, programmes)[0].children.map(x=>x.url)).toEqual(['/programs/education','/programs/skills']);
    expect(withProgrammeLinks(source, [])[0].children).toEqual([]);
  });
});
