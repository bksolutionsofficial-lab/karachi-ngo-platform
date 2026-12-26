import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/** About page — content is fully CMS-managed under the `about` slug. */
@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `<app-cms-page slug="about" [editorial]="true" />`,
})
export class AboutComponent {}
