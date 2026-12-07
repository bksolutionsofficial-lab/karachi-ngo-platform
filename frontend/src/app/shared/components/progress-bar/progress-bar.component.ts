import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LoadingService } from '../../../core/services/loading.service';

/**
 * Indeterminate top-of-page progress bar driven by in-flight requests. Deliberately thin and
 * non-blocking. Marked aria-hidden because it conveys no information the user must act on
 * (the spinner inside each action button announces its own busy state).
 */
@Component({
  selector: 'app-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (busy()) {
      <div class="progress" [class.progress--visible]="visible()" aria-hidden="true">
        <div class="progress__bar"></div>
      </div>
    }
  `,
  styles: [
    `
      .progress {
        position: fixed;
        inset: 0 0 auto;
        z-index: 300;
        height: 3px;
        overflow: hidden;
        background: transparent;
      }
      .progress__bar {
        height: 100%;
        width: 40%;
        background: linear-gradient(90deg, var(--brand-secondary), var(--brand-primary));
        border-radius: 0 3px 3px 0;
        animation: indeterminate 1.1s ease-in-out infinite;
      }
      @keyframes indeterminate {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(350%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .progress__bar {
          animation-duration: 2.4s;
        }
      }
    `,
  ],
})
export class ProgressBarComponent {
  readonly visible = input(true);
  private readonly loading = inject(LoadingService);

  readonly busy = computed(() => this.visible() && this.loading.busy());
}
