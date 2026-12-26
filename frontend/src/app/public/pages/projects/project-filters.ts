import { Project, ProjectCategory } from '../../../core/models/content.models';

export interface ProjectFilter {
  key: string;
  label: string;
  ids: number[];
}

/** Merge matching public labels, without dropping records from either category ID. */
export function groupProjectCategories(categories: ProjectCategory[]): ProjectFilter[] {
  const groups = new Map<string, ProjectFilter>();
  for (const category of categories) {
    const label = category.name.trim();
    const key = label.toLocaleLowerCase().replace(/\s+/g, ' ');
    if (!key) continue;
    const group = groups.get(key);
    if (group) group.ids.push(category.id);
    else groups.set(key, { key, label, ids: [category.id] });
  }
  return [...groups.values()];
}

export function filterProjects(projects: Project[], filter: ProjectFilter | undefined): Project[] {
  return filter
    ? projects.filter((p) => p.categoryId !== null && filter.ids.includes(p.categoryId))
    : projects;
}
