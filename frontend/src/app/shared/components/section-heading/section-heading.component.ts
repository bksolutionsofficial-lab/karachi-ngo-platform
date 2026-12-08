import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Public-site section heading with optional eyebrow, description and trailing link. */
@Component({
  selector: 'app-section-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="section-heading" [class.section-heading--center]="centered()">
      <div class="section-heading__text">
        @if (eyebrow()) {
          <p class="eyebrow">{{ eyebrow() }}</p>
        }
        <h2 class="section-heading__title">{{ title() }}</h2>
        @if (description()) {
          <p class="section-heading__description">{{ description() }}</p>
        }
      </div>
      <div class="section-heading__action"><ng-content /></div>
    </div>
  `,
  styles: [
    `
      .section-heading {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--space-4);
        margin-bottom: clamp(1.75rem, 4vw, 2.75rem);
      }
      .section-heading__text {
        max-width: 62ch;
      }
      .section-heading__title {
        margin: 0;
        font-size: clamp(1.6rem, 3vw, 2.2rem);
      }
      .section-heading__description {
        margin: var(--space-3) 0 0;
        color: var(--text-muted);
        font-size: var(--text-md);
        line-height: 1.6;
      }
      .section-heading__action:empty {
        display: none;
      }
      .section-heading--center {
        justify-content: center;
        text-align: center;
      }
      .section-heading--center .section-heading__text {
        margin-inline: auto;
      }
      @media (max-width: 640px) {
        .section-heading {
          flex-direction: column;
          align-items: flex-start;
        }
        .section-heading--center {
          align-items: center;
        }
      }
    `,
  ],
})
export class SectionHeadingComponent {
  readonly title = input.required<string>();
  readonly eyebrow = input('');
  readonly description = input('');
  readonly centered = input(false);
}
