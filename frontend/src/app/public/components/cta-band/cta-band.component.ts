import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/** Conversion band used at the end of most pages (donate / volunteer / partner). */
@Component({
  selector: 'app-cta-band',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <section class="cta-band">
      <div class="cta-band__inner">
        <div class="cta-band__text">
          <p class="eyebrow eyebrow--inverse">{{ eyebrow() }}</p>
          <h2 class="cta-band__title">{{ title() }}</h2>
          <p class="cta-band__body">{{ body() }}</p>
        </div>
        <div class="cta-band__actions">
          <app-button [link]="primaryLink()" variant="accent" size="lg">
            {{ primaryLabel() }}
          </app-button>
          @if (secondaryLabel()) {
            <app-button [link]="secondaryLink()" variant="ghost-light" size="lg">
              {{ secondaryLabel() }}
            </app-button>
          }
        </div>
      </div>
    </section>
  `,
  styleUrl: './cta-band.component.scss',
})
export class CtaBandComponent {
  readonly eyebrow = input('Get involved');
  readonly title = input('Education changes everything. Help us keep going.');
  readonly body = input(
    'Your time, skills or contribution fund classrooms, learning materials and teacher training for children in Karachi.',
  );
  readonly primaryLabel = input('Support our work');
  readonly primaryLink = input('/donation-information');
  readonly secondaryLabel = input('Volunteer with us');
  readonly secondaryLink = input('/volunteer');
}
