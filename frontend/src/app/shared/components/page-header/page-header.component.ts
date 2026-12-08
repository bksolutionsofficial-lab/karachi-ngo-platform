import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Consistent heading block for every admin screen. Actions are projected on the right. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="page-header__text">
        @if (eyebrow()) {
          <p class="page-header__eyebrow">{{ eyebrow() }}</p>
        }
        <h1 class="page-header__title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="page-header__actions"><ng-content /></div>
    </header>
  `,
  styles: [
    `
      .page-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--space-4);
        padding-bottom: var(--space-5);
        margin-bottom: var(--space-6);
        border-bottom: 1px solid var(--border-subtle);
      }
      .page-header__eyebrow {
        margin: 0 0 var(--space-1);
        font-size: var(--text-xs);
        font-weight: 700;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--brand-primary);
      }
      .page-header__title {
        margin: 0;
        font-size: clamp(1.5rem, 2.4vw, 1.9rem);
        font-family: var(--font-display);
      }
      .page-header__subtitle {
        margin: var(--space-2) 0 0;
        max-width: 70ch;
        color: var(--text-muted);
        font-size: var(--text-sm);
      }
      .page-header__actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
      }
      .page-header__actions:empty {
        display: none;
      }
    `,
  ],
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');
}
