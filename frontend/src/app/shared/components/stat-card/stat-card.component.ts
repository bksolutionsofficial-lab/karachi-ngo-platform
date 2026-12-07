import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Dashboard metric. Values are always supplied by a real API aggregate — this component never
 * invents, rounds up or animates toward a fabricated number.
 */
@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  template: `
    <article class="stat" [class.stat--muted]="muted()">
      <div class="stat__top">
        <span class="stat__icon" aria-hidden="true">{{ icon() }}</span>
        @if (hint()) {
          <span class="stat__hint">{{ hint() }}</span>
        }
      </div>
      <p class="stat__value">
        @if (prefix()) {
          <span class="stat__prefix">{{ prefix() }}</span>
        }
        @if (format() === 'number') {
          {{ value() | number: '1.0-0' }}
        } @else {
          {{ value() | number: '1.0-0' }}
        }
      </p>
      <p class="stat__label">{{ label() }}</p>
    </article>
  `,
  styles: [
    `
      .stat {
        display: flex;
        flex-direction: column;
        gap: var(--space-1);
        padding: var(--space-5);
        background: var(--surface);
        border: 1px solid var(--line-200);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-xs);
        height: 100%;
      }
      .stat--muted {
        opacity: 0.6;
      }
      .stat__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--space-2);
      }
      .stat__icon {
        display: grid;
        place-items: center;
        width: 2.25rem;
        height: 2.25rem;
        border-radius: var(--radius-md);
        background: var(--brand-primary-soft);
        font-size: 1.05rem;
      }
      .stat__hint {
        font-size: var(--text-xs);
        color: var(--ink-400);
        font-weight: 500;
      }
      .stat__value {
        margin: 0;
        font-family: var(--font-display);
        font-size: clamp(1.6rem, 2.6vw, 2.1rem);
        font-weight: 600;
        line-height: 1.1;
        color: var(--ink-900);
        font-variant-numeric: tabular-nums;
      }
      .stat__prefix {
        font-size: 0.62em;
        font-weight: 500;
        color: var(--ink-500);
        margin-right: 0.2em;
      }
      .stat__label {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--ink-500);
      }
    `,
  ],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly icon = input('📊');
  readonly hint = input('');
  readonly prefix = input('');
  readonly format = input<'number' | 'plain'>('number');
  readonly muted = input(false);

  protected readonly formatValue = computed(() => this.value());
}
