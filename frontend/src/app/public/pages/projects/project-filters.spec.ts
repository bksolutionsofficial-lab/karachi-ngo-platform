import { describe, expect, it } from 'vitest';
import { Project } from '../../../core/models/content.models';
import { filterProjects, groupProjectCategories } from './project-filters';

describe('project category filters', () => {
  it('merges duplicate display labels and includes projects from both category IDs', () => {
    const groups = groupProjectCategories([
      { id: 1, name: 'Inclusive Education', slug: 'first' },
      { id: 2, name: ' inclusive  education ', slug: 'second' },
      { id: 3, name: 'Skills', slug: 'skills' },
    ]);
    expect(groups).toHaveLength(2);
    const projects = [
      { categoryId: 1 },
      { categoryId: 2 },
      { categoryId: 3 },
      { categoryId: null },
    ] as Project[];
    expect(filterProjects(projects, groups[0])).toEqual(projects.slice(0, 2));
    expect(filterProjects(projects, undefined)).toEqual(projects);
  });
});
