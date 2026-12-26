import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/** Our Team — CMS page `our-team` (team profiles are edited as structured CMS content). */
@Component({
  selector: 'app-our-team',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `<app-cms-page slug="our-team" [editorial]="true" />`,
})
export class OurTeamComponent {}
