import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CmsPageComponent } from '../cms-page/cms-page.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';

/** Partner With Us — CMS page `become-a-partner`, followed by a contact call to action. */
@Component({
  selector: 'app-partner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CmsPageComponent, CtaBandComponent],
  template: `
    <app-cms-page slug="become-a-partner" [editorial]="true" />
    <div class="container">
      <app-cta-band
        eyebrow="Start a conversation"
        title="Tell us what you want to change."
        body="We co-design partnerships around shared goals — funding, in-kind support, employee volunteering or curriculum expertise."
        primaryLabel="Contact our partnerships team"
        primaryLink="/contact"
        secondaryLabel="See our programmes"
        secondaryLink="/programs"
      />
    </div>
  `,
})
export class PartnerComponent {}
