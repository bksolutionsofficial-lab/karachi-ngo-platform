import { Project } from '../../../core/models/content.models';

export function projectsForProgramme(projects: Project[], programId: number | undefined): Project[] {
  if (programId == null) return [];
  return projects.filter(project => project.programId === programId);
}
