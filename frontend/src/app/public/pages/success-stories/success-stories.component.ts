import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/** Success Stories — CMS page `success-stories`. */
@Component({
  selector: 'app-success-stories',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `<app-cms-page slug="success-stories" [editorial]="true" />`,
})
export class SuccessStoriesComponent {}
