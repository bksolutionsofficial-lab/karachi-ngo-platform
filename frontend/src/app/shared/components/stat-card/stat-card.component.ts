import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

/**
 * Dashboard metric. Values are always supplied by a real API aggregate — this component never
 * invents, rounds up or animates toward a fabricated number.
 */
@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, IconComponent],
  template: `
    <article class="stat" [class.stat--muted]="muted()">
      <div class="stat__top">
        <span class="stat__icon" aria-hidden="true">
          <app-icon [name]="icon()" [size]="17" />
        </span>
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
        height: 100%;
        padding: var(--space-5);
        background: var(--surface-raised);
        border: var(--card-border);
        border-radius: var(--radius-card);
        box-shadow: var(--card-shadow);
        transition:
          border-color var(--transition),
          box-shadow var(--transition);
      }

      .stat:hover {
        border-color: var(--border-strong);
        box-shadow: var(--card-shadow-hover);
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
        border-radius: var(--radius-control);
        background: var(--brand-primary-soft);
        color: var(--brand-primary);
      }
      .stat__hint {
        font-size: var(--text-xs);
        color: var(--text-faint);
        font-weight: 500;
      }
      .stat__value {
        margin: 0;
        font-family: var(--font-display);
        font-size: clamp(1.6rem, 2.6vw, 2.1rem);
        font-weight: 600;
        line-height: 1.1;
        color: var(--text-strong);
        font-variant-numeric: tabular-nums;
      }
      .stat__prefix {
        font-size: 0.62em;
        font-weight: 500;
        color: var(--text-muted);
        margin-right: 0.2em;
      }
      .stat__label {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
    `,
  ],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  /** Named icon; a dashboard tile is the one place a stray glyph is most visible. */
  readonly icon = input<IconName>('chart');
  readonly hint = input('');
  readonly prefix = input('');
  readonly format = input<'number' | 'plain'>('number');
  readonly muted = input(false);

  protected readonly formatValue = computed(() => this.value());
}
