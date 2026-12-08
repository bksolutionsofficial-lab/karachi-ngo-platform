import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  EmptyIcon,
  EmptyStateComponent,
} from '../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { AlertComponent } from '../../shared/components/alert/alert.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

export interface FilterSelect {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

/**
 * Shared chrome for every admin collection screen: header, filter bar, loading state, empty state,
 * paginated table shell and error banner.
 *
 * <p>The table body is projected, so each feature decides its own columns while the surrounding
 * behaviour (pagination callback, busy announcements, empty-state copy) stays identical across the
 * panel. That consistency is what makes 20 screens feel like one product.
 */
@Component({
  selector: 'app-content-list-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    SkeletonComponent,
    EmptyStateComponent,
    PaginationComponent,
    AlertComponent,
    ButtonComponent,
    FormFieldComponent,
  ],
  template: `
    <app-page-header [title]="title()" [subtitle]="subtitle()" [eyebrow]="eyebrow()">
      <ng-content select="[header-actions]" />
    </app-page-header>

    @if (filterForm(); as form) {
      <form class="filter-bar" [formGroup]="form" (ngSubmit)="applyFilters.emit()" role="search">
        <app-form-field [label]="searchLabel()" [inputId]="searchId()">
          <input
            [id]="searchId()"
            type="search"
            [formControlName]="searchControl()"
            [placeholder]="searchPlaceholder()"
            autocomplete="off"
          />
        </app-form-field>

        @for (select of selects(); track select.key) {
          <app-form-field [label]="select.label" [inputId]="searchId() + '-' + select.key">
            <select
              [id]="searchId() + '-' + select.key"
              [formControlName]="select.key"
              (change)="applyFilters.emit()"
            >
              @for (option of select.options; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </app-form-field>
        }

        <div class="filter-bar__actions">
          <app-button type="submit" variant="ghost" size="sm">Apply</app-button>
          <app-button variant="quiet" size="sm" (pressed)="resetFilters.emit()">Reset</app-button>
        </div>
      </form>
    }

    @if (error()) {
      <app-alert tone="danger" [title]="errorTitle()">{{ error() }}</app-alert>
    }

    @if (loading()) {
      <div class="list-card list-card--loading" aria-busy="true">
        @for (row of skeletonRows; track row) {
          <app-skeleton height="3.2rem" radius="var(--radius-sm)" />
        }
      </div>
    } @else if (totalElements() === 0) {
      <app-empty-state [icon]="emptyIcon()" [title]="emptyTitle()" [message]="emptyMessage()">
        <ng-content select="[empty-action]" />
      </app-empty-state>
    } @else {
      <div class="list-card">
        <ng-content />
      </div>

      <app-pagination
        [page]="page()"
        [size]="pageSize()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        (pageChange)="pageChange.emit($event)"
      />
    }
  `,
  styleUrl: './content-list-shell.component.scss',
})
export class ContentListShellComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');

  readonly filterForm = input<FormGroup | null>(null);
  readonly searchControl = input('q');
  readonly searchLabel = input('Search');
  readonly searchId = input('list-search');
  readonly searchPlaceholder = input('Search…');
  readonly selects = input<FilterSelect[]>([]);

  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly errorTitle = input('The list could not be loaded');

  readonly page = input(0);
  readonly pageSize = input(20);
  readonly totalElements = input(0);
  readonly totalPages = input(1);

  readonly emptyIcon = input<EmptyIcon>('document');
  readonly emptyTitle = input('Nothing to show yet');
  readonly emptyMessage = input('');

  readonly applyFilters = output<void>();
  readonly resetFilters = output<void>();
  readonly pageChange = output<number>();

  protected readonly skeletonRows = [1, 2, 3, 4, 5];
  protected readonly hasRows = computed(() => this.totalElements() > 0);
}
