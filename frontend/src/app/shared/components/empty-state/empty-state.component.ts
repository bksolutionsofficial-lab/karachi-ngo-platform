import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Shown wherever a collection can legitimately be empty, with a next action where one exists. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty" role="status">
      <div class="empty__icon" aria-hidden="true">{{ icon() }}</div>
      <h3 class="empty__title">{{ title() }}</h3>
      @if (message()) {
        <p class="empty__message">{{ message() }}</p>
      }
      <div class="empty__action"><ng-content /></div>
    </div>
  `,
  styles: [
    `
      .empty {
        display: grid;
        justify-items: center;
        gap: var(--space-2);
        padding: clamp(2rem, 6vw, 3.5rem) var(--space-4);
        text-align: center;
        background: var(--surface);
        border: 1px dashed var(--line-200);
        border-radius: var(--radius-lg);
      }
      .empty__icon {
        display: grid;
        place-items: center;
        width: 3rem;
        height: 3rem;
        font-size: 1.4rem;
        border-radius: 50%;
        background: var(--surface-sunken);
      }
      .empty__title {
        margin: 0;
        font-family: var(--font-body);
        font-size: var(--text-md);
        font-weight: 600;
        color: var(--ink-800);
      }
      .empty__message {
        margin: 0;
        max-width: 42ch;
        color: var(--ink-500);
        font-size: var(--text-sm);
      }
      .empty__action:not(:empty) {
        margin-top: var(--space-3);
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input('📄');
  readonly title = input('Nothing here yet');
  readonly message = input('');
}
