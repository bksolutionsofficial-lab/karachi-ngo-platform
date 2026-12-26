import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/** Our Story — CMS page `our-story`. */
@Component({
  selector: 'app-our-story',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `<app-cms-page slug="our-story" [editorial]="true" />`,
})
export class OurStoryComponent {}
