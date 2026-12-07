import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

/** Inline contextual message. `role` is assertive only for danger. */
@Component({
  selector: 'app-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="alert"
      [class]="'alert--' + tone()"
      [attr.role]="tone() === 'danger' ? 'alert' : 'status'"
      [attr.aria-live]="tone() === 'danger' ? 'assertive' : 'polite'"
    >
      <span class="alert__icon" aria-hidden="true">{{ icon() }}</span>
      <div class="alert__body">
        @if (title()) {
          <p class="alert__title">{{ title() }}</p>
        }
        <div class="alert__content"><ng-content /></div>
      </div>
      @if (dismissible()) {
        <button type="button" class="alert__close" aria-label="Dismiss" (click)="dismiss.emit()">
          <span aria-hidden="true">×</span>
        </button>
      }
    </div>
  `,
  styles: [
    `
      .alert {
        display: flex;
        gap: var(--space-3);
        padding: var(--space-4);
        border-radius: var(--radius-md);
        border: 1px solid transparent;
        font-size: var(--text-sm);
        line-height: 1.55;
      }
      .alert__icon {
        line-height: 1.4;
      }
      .alert__body {
        flex: 1;
        min-width: 0;
      }
      .alert__title {
        margin: 0 0 var(--space-1);
        font-weight: 650;
      }
      .alert__content:empty {
        display: none;
      }
      .alert__content ::ng-deep p {
        margin: 0;
      }
      .alert__content ::ng-deep ul {
        margin: var(--space-2) 0 0;
      }
      .alert__close {
        background: transparent;
        border: 0;
        cursor: pointer;
        padding: 0;
        font-size: 1.25rem;
        line-height: 1;
        color: inherit;
        opacity: 0.7;
      }
      .alert__close:hover {
        opacity: 1;
      }
      .alert--info {
        background: var(--info-soft);
        border-color: #cfe2f0;
        color: #164966;
      }
      .alert--success {
        background: var(--success-soft);
        border-color: #cbe8d7;
        color: #145c37;
      }
      .alert--warning {
        background: var(--warning-soft);
        border-color: #f0dfb8;
        color: #7d5308;
      }
      .alert--danger {
        background: var(--danger-soft);
        border-color: #f0cfcd;
        color: #8b1d17;
      }
    `,
  ],
})
export class AlertComponent {
  readonly tone = input<AlertTone>('info');
  readonly title = input('');
  readonly dismissible = input(false);
  readonly dismiss = output<void>();

  readonly icon = () => ({ info: 'ℹ️', success: '✅', warning: '⚠️', danger: '⛔' })[this.tone()];
}
