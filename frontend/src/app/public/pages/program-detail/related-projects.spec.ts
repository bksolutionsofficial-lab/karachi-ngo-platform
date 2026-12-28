import { describe, expect, it } from 'vitest';
import { Project } from '../../../core/models/content.models';
import { projectsForProgramme } from './related-projects';
describe('related projects', () => {
  const projects = [{id:1, programId:5}, {id:2, programId:6}, {id:3, programId:5}, {id:4, programId:null}] as Project[];
  it('returns only projects attached to the current programme', () => {
    expect(projectsForProgramme(projects,5).map(p=>p.id)).toEqual([1,3]);
    expect(projectsForProgramme(projects,6).map(p=>p.id)).toEqual([2]);
  });
  it('handles missing and empty programmes without showing unrelated projects', () => {
    expect(projectsForProgramme(projects,undefined)).toEqual([]);
    expect(projectsForProgramme(projects,10)).toEqual([]);
  });
});
