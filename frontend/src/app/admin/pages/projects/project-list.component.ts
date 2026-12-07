import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Project, ProjectCategory } from '../../../core/models/content.models';
import { PageResponse, ApiError } from '../../../core/models/api.models';
import { ProgrammeAdminService } from '../../../core/services/content-admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import {
  ContentListShellComponent,
  FilterSelect,
} from '../../components/content-list-shell.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

/**
 * Projects list.
 *
 * Publishing and deleting are separate actions with separate permissions; deleting is confirmed
 * because it removes content from the public site.
 */
@Component({
  selector: 'app-project-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    ContentListShellComponent,
    ButtonComponent,
    BadgeComponent,
  ],
  templateUrl: './project-list.html',
  styleUrl: '../../components/content-list-shell.component.scss',
})
export class ProjectListComponent {
  private readonly service = inject(ProgrammeAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<PageResponse<Project> | null>(null);
  protected readonly categoryList = signal<ProjectCategory[]>([]);

  protected readonly filters = this.fb.nonNullable.group({
    q: [''],
    status: [''],
  });

  protected readonly categoryOptions = computed(() => [
    { value: '', label: 'All categories' },
    ...this.categoryList().map((category) => ({
      value: String(category.id),
      label: category.name,
    })),
  ]);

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
    {
      key: 'category',
      label: 'Category',
      options: this.categoryOptions(),
    },
  ];

  protected readonly rows = computed(() => this.result()?.content ?? []);
  protected readonly total = computed(() => this.result()?.totalElements ?? 0);
  protected readonly currentPage = computed(() => this.result()?.page ?? 0);
  protected readonly totalPages = computed(() => this.result()?.totalPages ?? 1);

  constructor() {
    this.service.projectCategories().subscribe({
      next: (categories) => this.categoryList.set(categories),
      error: () => undefined,
    });
    this.load(0);
  }

  protected reload(page: number): void {
    this.load(page);
  }

  protected reset(): void {
    this.filters.reset({ q: '', status: '' });
    this.load(0);
  }

  protected publicUrl(slug: string): string {
    return `${window.location.origin}/projects/${slug}`;
  }

  protected togglePublish(item: Project): void {
    const publishing = item.publishStatus !== 'PUBLISHED';
    this.service.publishProject(item.id, publishing).subscribe({
      next: () => {
        this.toast.success(publishing ? 'Published' : 'Unpublished');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Action failed', error.message),
    });
  }

  protected async remove(item: Project): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete this item?',
      message:
        'It will disappear from the public site. The audit trail and revision history are retained.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.service.deleteProject(item.id).subscribe({
      next: () => {
        this.toast.success('Deleted');
        this.load(this.currentPage());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    const { q, status } = this.filters.getRawValue();
    this.service
      .projects({ q: q || undefined, status: status || undefined, page })
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) {
          this.error.set('The list could not be loaded. Check your connection and try again.');
          return;
        }
        this.result.set(response);
      });
  }
}
