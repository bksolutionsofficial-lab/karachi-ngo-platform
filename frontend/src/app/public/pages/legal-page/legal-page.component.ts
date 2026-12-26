import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';

/**
 * Legal pages (privacy policy, terms and conditions).
 *
 * The copy is owned by the content team, not by code: each route supplies a CSV slug via route
 * `data`, and the content is edited in the CMS like any other page. This wrapper exists only so the
 * two URLs are typed, titled and canonicalised independently of the generic `/pages/:slug` route.
 */
@Component({
  selector: 'app-legal-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent],
  template: `
    <div class="legal">
      <app-cms-page [slug]="slug()" />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .legal {
        display: block;
      }
    `,
  ],
})
export class LegalPageComponent {
  readonly slug = input('');
}
