import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CmsPage } from '../../../core/models/content.models';
import { PageResponse } from '../../../core/models/api.models';
import { CmsAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { ApiError } from '../../../core/models/api.models';

/**
 * CMS page list.
 *
 * Legal and system pages cannot be deleted (the API enforces this), so the delete action is simply
 * not rendered for them — an editor sees an honest UI instead of a button that always fails.
 */
@Component({
  selector: 'app-cms-page-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    ContentListShellComponent,
    ButtonComponent,
    BadgeComponent,
  ],
  template: `
    <app-content-list-shell
      title="Pages"
      subtitle="Every public page of the website, including the legal pages. Content is versioned — previous revisions are retained."
      eyebrow="Website content"
      [filterForm]="filters"
      searchId="cms-search"
      searchPlaceholder="Search by title or slug…"
      [selects]="selects()"
      [loading]="loading()"
      [error]="error()"
      [page]="currentPage()"
      [pageSize]="page()?.size ?? 20"
      [totalElements]="total()"
      [totalPages]="totalPages()"
      emptyIcon="document"
      emptyTitle="No pages match those filters"
      emptyMessage="Clear the filters, or create a new page."
      (applyFilters)="reload(0)"
      (resetFilters)="reset()"
      (pageChange)="reload($event)"
    >
      <div header-actions>
        <app-button variant="ghost" size="sm" link="/admin/cms/homepage"
          >Homepage sections</app-button
        >
        <app-button variant="ghost" size="sm" link="/admin/cms/navigation">Navigation</app-button>
        @if (store.can('MANAGE_PAGE')) {
          <app-button size="sm" link="/admin/cms/pages/new">New page</app-button>
        }
      </div>

      <table class="data-table">
        <caption class="sr-only">
          CMS pages
        </caption>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
            <th scope="col">Updated</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (item of rows(); track item.id) {
            <tr>
              <td>
                <a class="cell-title row-link" [routerLink]="['/admin/cms/pages', item.id]">{{
                  item.title
                }}</a>
                <div class="cell-muted">/{{ item.slug }}</div>
              </td>
              <td>
                <span class="type-chip">{{ item.pageType }}</span>
              </td>
              <td><app-badge [status]="item.status" /></td>
              <td class="cell-muted nowrap">{{ item.updatedAt | date: 'd MMM y, HH:mm' }}</td>
              <td class="cell-actions">
                <a class="row-link" [routerLink]="['/admin/cms/pages', item.id]">Edit</a>
                @if (item.status === 'PUBLISHED') {
                  <a
                    class="row-link view-link"
                    [href]="publicUrl(item.slug)"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View ↗
                  </a>
                }
                @if (canDelete(item) && store.can('MANAGE_PAGE')) {
                  <button type="button" class="row-link row-link--button" (click)="remove(item)">
                    Delete
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-content-list-shell>
  `,
  styles: [
    `
      .type-chip {
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--text-muted);
        background: var(--surface-muted);
        padding: 0.1rem 0.4rem;
        border-radius: var(--radius-sm);
      }
      .nowrap {
        white-space: nowrap;
      }
      .view-link {
        margin-left: var(--space-3);
        color: var(--text-faint);
      }
      .row-link--button {
        margin-left: var(--space-3);
        border: 0;
        background: transparent;
        padding: 0;
        cursor: pointer;
        font-family: inherit;
        color: var(--danger);
      }
    `,
  ],
})
export class CmsPageListComponent {
  private readonly cms = inject(CmsAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<PageResponse<CmsPage> | null>(null);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    status: [''],
  });

  protected readonly selects: () => FilterSelect[] = () => [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'PUBLISHED', label: 'Published' },
        { value: 'DRAFT', label: 'Draft' },
        { value: 'ARCHIVED', label: 'Archived' },
      ],
    },
  ];

  protected readonly rows = computed(() => this.page()?.content ?? []);
  protected readonly total = computed(() => this.page()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.page()?.page ?? 0);
  protected readonly totalPages = computed(() => this.page()?.totalPages ?? 1);

  constructor() {
    this.reload(0);
  }

  protected reload(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.cms.pages({ q: q || undefined, status: status || undefined, page }).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.error.set(error.message);
      },
    });
  }

  protected reset(): void {
    this.filters.reset({ q: '', status: '' });
    this.reload(0);
  }

  protected canDelete(page: CmsPage): boolean {
    // Legal pages are protected by the backend; system pages are not deletable either.
    return page.pageType !== 'LEGAL' && page.pageType !== 'SYSTEM';
  }

  protected async remove(page: CmsPage): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: `Delete “${page.title}”?`,
      message:
        'The page is removed from the public site. Its revision history is retained in the database.',
      confirmLabel: 'Delete page',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.cms.deletePage(page.id).subscribe({
      next: () => {
        this.toast.success('Page deleted');
        this.reload(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  protected publicUrl(slug: string): string {
    return `${window.location.origin}/pages/${slug}`;
  }
}
