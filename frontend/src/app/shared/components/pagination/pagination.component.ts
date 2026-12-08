import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

/**
 * Accessible pager. Uses aria-live to announce the page change, exposes total results, and
 * collapses to a compact range label on very small screens.
 */
@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  template: `
    <nav class="pager" aria-label="Pagination">
      <p class="pager__summary" aria-live="polite">
        @if (totalElements() === 0) {
          No results
        } @else {
          Showing <strong>{{ rangeStart() }}–{{ rangeEnd() }}</strong> of
          <strong>{{ totalElements() }}</strong>
        }
      </p>
      <div class="pager__controls">
        <app-button
          variant="ghost"
          size="sm"
          [disabled]="page() === 0"
          (pressed)="goTo(page() - 1)"
        >
          Previous
        </app-button>
        <span class="pager__page">Page {{ page() + 1 }} of {{ Math.max(totalPages(), 1) }}</span>
        <app-button
          variant="ghost"
          size="sm"
          [disabled]="page() >= totalPages() - 1"
          (pressed)="goTo(page() + 1)"
        >
          Next
        </app-button>
      </div>
    </nav>
  `,
  styles: [
    `
      .pager {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
        padding-top: var(--space-4);
        border-top: 1px solid var(--border-hairline);
        margin-top: var(--space-4);
      }
      .pager__summary {
        margin: 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .pager__controls {
        display: flex;
        align-items: center;
        gap: var(--space-2);
      }
      .pager__page {
        font-size: var(--text-sm);
        font-weight: 500;
        color: var(--text-heading);
        padding-inline: var(--space-2);
      }
      @media (max-width: 520px) {
        .pager {
          justify-content: center;
        }
        .pager__page {
          display: none;
        }
      }
    `,
  ],
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly size = input(20);
  readonly totalElements = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly Math = Math;

  readonly rangeStart = computed(() =>
    this.totalElements() === 0 ? 0 : this.page() * this.size() + 1,
  );
  readonly rangeEnd = computed(() =>
    Math.min((this.page() + 1) * this.size(), this.totalElements()),
  );

  goTo(page: number): void {
    if (page >= 0 && page < Math.max(this.totalPages(), 1) && page !== this.page()) {
      this.pageChange.emit(page);
    }
  }
}
