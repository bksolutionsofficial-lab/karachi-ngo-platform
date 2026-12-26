import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/** Mission & Vision — CMS page `mission-vision`. */
@Component({
  selector: 'app-mission-vision',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `<app-cms-page slug="mission-vision" [editorial]="true" />`,
})
export class MissionVisionComponent {}
