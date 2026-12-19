import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

/**
 * Status pill. Tone is derived from a semantic status string when one is supplied, so the same
 * status always reads the same colour everywhere in the product.
 */
@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge--' + tone()">{{ label() }}</span>`,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.35em;
        padding: var(--s-1) var(--s-3);
        border-radius: var(--radius-pill);
        font-size: var(--text-xs);
        font-weight: 600;
        letter-spacing: 0.01em;
        line-height: 1.6;
        white-space: nowrap;
      }
      .badge--neutral {
        background: var(--surface-muted);
        color: var(--text-body);
      }
      .badge--success {
        background: var(--success-soft);
        color: var(--success-text-on-soft);
      }
      .badge--warning {
        background: var(--warning-soft);
        color: var(--warning-text-on-soft);
      }
      .badge--danger {
        background: var(--danger-soft);
        color: var(--danger-text-on-soft);
      }
      .badge--info {
        background: var(--info-soft);
        color: var(--info-text-on-soft);
      }
      .badge--brand {
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
      }
    `,
  ],
})
export class BadgeComponent {
  readonly status = input<string>('');
  readonly text = input<string>('');
  readonly toneInput = input<BadgeTone | null>(null, { alias: 'tone' });

  readonly label = computed(() => this.text() || humanise(this.status()));

  readonly tone = computed<BadgeTone>(() => {
    if (this.toneInput()) {
      return this.toneInput() as BadgeTone;
    }
    const status = this.status().toUpperCase();
    if (
      ['PUBLISHED', 'ACTIVE', 'VERIFIED', 'APPROVED', 'RESPONDED', 'COMPLETED'].includes(status)
    ) {
      return 'success';
    }
    if (
      [
        'DRAFT',
        'PENDING',
        'UNDER_REVIEW',
        'NEW',
        'ON_HOLD',
        'PLANNED',
        'IN_PROGRESS',
        'INACTIVE',
      ].includes(status)
    ) {
      return 'warning';
    }
    if (
      ['REJECTED', 'SUSPENDED', 'CANCELLED', 'REFUNDED', 'SPAM', 'ARCHIVED', 'WITHDRAWN'].includes(
        status,
      )
    ) {
      return 'danger';
    }
    if (['ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER'].includes(status)) {
      return 'brand';
    }
    return 'neutral';
  });
}

export function humanise(value: string): string {
  if (!value) {
    return '';
  }
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
