import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

/** Renders the toast stack. Live region is polite so it does not interrupt the current task. */
@Component({
  selector: 'app-toast-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" role="status" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.items(); track toast.id) {
        <div class="toast" [class]="'toast--' + toast.tone">
          <div class="toast__body">
            <p class="toast__title">{{ toast.title }}</p>
            @if (toast.message) {
              <p class="toast__message">{{ toast.message }}</p>
            }
          </div>
          <button
            type="button"
            class="toast__close"
            aria-label="Dismiss notification"
            (click)="toasts.dismiss(toast.id)"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        z-index: 200;
        right: var(--space-4);
        bottom: var(--space-4);
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        width: min(24rem, calc(100vw - 2rem));
        pointer-events: none;
      }
      .toast {
        display: flex;
        gap: var(--space-3);
        align-items: flex-start;
        padding: var(--space-3) var(--space-4);
        border-radius: var(--radius-control);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-left: 4px solid var(--text-faint);
        box-shadow: var(--shadow-md);
        pointer-events: auto;
        animation: toast-in 180ms cubic-bezier(0.2, 0.7, 0.3, 1);
      }
      .toast--success {
        border-left-color: var(--success);
      }
      .toast--error {
        border-left-color: var(--danger);
      }
      .toast--warning {
        border-left-color: var(--warning);
      }
      .toast--info {
        border-left-color: var(--info);
      }
      .toast__body {
        flex: 1;
        min-width: 0;
      }
      .toast__title {
        margin: 0;
        font-weight: 600;
        font-size: var(--text-sm);
        color: var(--text-strong);
      }
      .toast__message {
        margin: var(--s-1) 0 0;
        font-size: var(--text-xs);
        color: var(--text-muted);
        line-height: 1.5;
      }
      .toast__close {
        background: transparent;
        border: 0;
        cursor: pointer;
        color: var(--text-faint);
        font-size: var(--fs-h4);
        line-height: 1;
        padding: 0;
      }
      .toast__close:hover {
        color: var(--text-heading);
      }
      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      @media (max-width: 540px) {
        .toast-stack {
          left: var(--space-3);
          right: var(--space-3);
          bottom: var(--space-3);
          width: auto;
        }
      }
    `,
  ],
})
export class ToastOutletComponent {
  protected readonly toasts = inject(ToastService);
}
