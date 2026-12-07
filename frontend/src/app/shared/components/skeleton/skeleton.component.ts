import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Shimmer placeholder shown while content loads, avoiding layout shift and blank screens. */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="skeleton" [style]="styles()" aria-hidden="true"></div>`,
  styles: [
    `
      .skeleton {
        position: relative;
        overflow: hidden;
        background: var(--surface-sunken);
        border-radius: var(--radius-sm);
      }
      .skeleton::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent, rgb(255 255 255 / 65%), transparent);
        animation: shimmer 1.4s infinite;
      }
      @keyframes shimmer {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(100%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .skeleton::after {
          animation: none;
        }
      }
    `,
  ],
})
export class SkeletonComponent {
  readonly width = input('100%');
  readonly height = input('1rem');
  readonly radius = input('var(--radius-sm)');

  readonly styles = computed(() => ({
    width: this.width(),
    height: this.height(),
    borderRadius: this.radius(),
  }));
}
