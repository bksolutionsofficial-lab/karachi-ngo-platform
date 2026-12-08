import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { NavItem } from '../../../core/models/content.models';
import { CmsAdminService } from '../../../core/services/content-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ApiError } from '../../../core/models/api.models';

type Location = 'HEADER' | 'FOOTER' | 'FOOTER_LEGAL';

/**
 * Navigation builder.
 *
 * Three independent menus (header, footer, legal footer). Items can be nested one level deep, which
 * is enough for the site's information architecture and keeps the mobile menu usable.
 *
 * Only internal paths (`/about`) or absolute https URLs are accepted — the API rejects
 * `javascript:` and other schemes, and the validation here explains that before submission.
 */
@Component({
  selector: 'app-navigation-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    FormFieldComponent,
    ButtonComponent,
    AlertComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      title="Navigation"
      subtitle="Menus shown in the site header and footer. Order determines display order."
      eyebrow="Website content"
    >
      <app-button variant="ghost" size="sm" link="/admin/cms/pages">← Pages</app-button>
    </app-page-header>

    <div class="location-tabs" role="tablist" aria-label="Menu location">
      @for (tab of tabs; track tab.value) {
        <button
          type="button"
          role="tab"
          class="tab"
          [class.tab--active]="location() === tab.value"
          [attr.aria-selected]="location() === tab.value"
          (click)="selectLocation(tab.value)"
        >
          {{ tab.label }}
        </button>
      }
    </div>

    @if (error()) {
      <app-alert tone="danger" title="Navigation could not be loaded">{{ error() }}</app-alert>
    }

    <div class="nav-layout">
      <div class="nav-list-card">
        @if (loading()) {
          <app-skeleton height="20rem" radius="var(--radius-card)" />
        } @else if (items().length === 0) {
          <app-empty-state
            icon="compass"
            title="This menu is empty"
            message="Add an item to start building this navigation. The public site falls back to a default menu until you do."
          />
        } @else {
          <ul class="nav-items">
            @for (item of items(); track item.id; let index = $index) {
              <li class="nav-item" [class.nav-item--child]="!!item.parentId">
                <div class="nav-item__main">
                  <span class="nav-item__order">{{ index + 1 }}</span>
                  <div class="nav-item__body">
                    <span class="nav-item__label">{{ item.label }}</span>
                    <span class="nav-item__url">{{ item.url }}</span>
                  </div>
                  @if (!item.visible) {
                    <span class="nav-item__hidden">Hidden</span>
                  }
                  @if (item.openNewTab) {
                    <span class="nav-item__badge">New tab</span>
                  }
                  <div class="nav-item__actions">
                    <button
                      type="button"
                      class="mini"
                      [disabled]="index === 0"
                      (click)="move(index, -1)"
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      class="mini"
                      [disabled]="index === items().length - 1"
                      (click)="move(index, 1)"
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                    <button type="button" class="mini" (click)="edit(item)" aria-label="Edit item">
                      Edit
                    </button>
                    <button
                      type="button"
                      class="mini mini--danger"
                      (click)="remove(item)"
                      aria-label="Delete item"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            }
          </ul>
        }
      </div>

      <div class="nav-form-card">
        <h2 class="nav-form-card__title">{{ editing() ? 'Edit item' : 'Add an item' }}</h2>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <app-form-field label="Label" inputId="nav-label" [required]="true">
            <input
              id="nav-label"
              type="text"
              formControlName="label"
              placeholder="e.g. Our programmes"
            />
          </app-form-field>

          <app-form-field
            label="Link"
            inputId="nav-url"
            [required]="true"
            hint="An internal path like /programs, or a full https:// URL."
          >
            <input id="nav-url" type="text" formControlName="url" placeholder="/programs" />
          </app-form-field>

          <app-form-field
            label="Parent item"
            inputId="nav-parent"
            hint="Nest one level under an existing top-level item."
          >
            <select id="nav-parent" formControlName="parentId">
              <option value="">Top level</option>
              @for (item of topLevel(); track item.id) {
                <option [value]="item.id.toString()">{{ item.label }}</option>
              }
            </select>
          </app-form-field>

          <app-form-field label="Sort order" inputId="nav-sort">
            <input id="nav-sort" type="number" formControlName="sortOrder" min="0" max="999" />
          </app-form-field>

          <label class="check">
            <input type="checkbox" formControlName="visible" />
            <span>Visible on the site</span>
          </label>
          <label class="check">
            <input type="checkbox" formControlName="openNewTab" />
            <span>Open in a new tab</span>
          </label>

          <div class="form-actions">
            <app-button type="submit" [loading]="saving()">
              {{ editing() ? 'Save item' : 'Add item' }}
            </app-button>
            @if (editing()) {
              <app-button variant="ghost" (pressed)="cancelEdit()">Cancel</app-button>
            }
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .location-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
        padding: 0.3rem;
        background: var(--surface-muted);
        border-radius: var(--radius-control);
        margin-bottom: var(--space-5);
        width: fit-content;
      }
      .tab {
        padding: 0.45rem 0.9rem;
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        font-family: inherit;
        font-size: var(--text-sm);
        font-weight: 550;
        color: var(--text-muted);
        cursor: pointer;
      }
      .tab:hover {
        color: var(--text-strong);
      }
      .tab--active {
        background: var(--surface-raised);
        color: var(--brand-primary-strong);
        font-weight: 650;
        box-shadow: var(--shadow-xs);
      }
      app-alert {
        display: block;
        margin-bottom: var(--space-4);
      }
      .nav-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22rem;
        gap: var(--space-5);
        align-items: start;
      }
      .nav-list-card,
      .nav-form-card {
        padding: var(--space-4);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .nav-form-card {
        position: sticky;
        top: 5.5rem;
      }
      .nav-form-card__title {
        margin: 0 0 var(--space-4);
        font-size: 1.05rem;
      }
      .nav-items {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: var(--space-2);
      }
      .nav-item--child {
        margin-left: var(--space-6);
      }
      .nav-item__main {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-2) var(--space-3);
        border-radius: var(--radius-control);
        background: var(--surface-muted);
        border: 1px solid transparent;
      }
      .nav-item__main:hover {
        border-color: var(--border-subtle);
      }
      .nav-item__order {
        font-size: 0.65rem;
        font-weight: 700;
        color: var(--text-faint);
        min-width: 1.2rem;
        font-variant-numeric: tabular-nums;
      }
      .nav-item__body {
        flex: 1;
        min-width: 0;
        display: grid;
      }
      .nav-item__label {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-heading);
      }
      .nav-item__url {
        font-family: var(--font-mono);
        font-size: 0.66rem;
        color: var(--text-faint);
      }
      .nav-item__hidden,
      .nav-item__badge {
        font-size: 0.58rem;
        font-weight: 700;
        text-transform: uppercase;
        padding: 0.1rem 0.35rem;
        border-radius: var(--radius-sm);
      }
      .nav-item__hidden {
        background: var(--warning-soft);
        color: var(--warning-text-on-soft);
      }
      .nav-item__badge {
        background: var(--info-soft);
        color: var(--info-text-on-soft);
      }
      .nav-item__actions {
        display: flex;
        gap: 0.2rem;
      }
      .mini {
        border: 1px solid var(--border-subtle);
        background: var(--surface-raised);
        border-radius: var(--radius-sm);
        padding: 0.15rem 0.4rem;
        font-size: 0.65rem;
        font-weight: 600;
        color: var(--text-muted);
        cursor: pointer;
      }
      .mini:hover:not(:disabled) {
        border-color: var(--brand-primary);
        color: var(--brand-primary);
      }
      .mini:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .mini--danger:hover {
        border-color: var(--danger);
        color: var(--danger);
      }
      .check {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        font-size: var(--text-sm);
        color: var(--text-body);
        cursor: pointer;
        margin-bottom: var(--space-3);
      }
      .check input {
        accent-color: var(--brand-primary);
      }
      .form-actions {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-4);
      }
      @media (max-width: 1024px) {
        .nav-layout {
          grid-template-columns: 1fr;
        }
        .nav-form-card {
          position: static;
        }
      }
      @media (max-width: 620px) {
        .nav-item__main {
          flex-wrap: wrap;
        }
        .nav-item__actions {
          width: 100%;
          justify-content: flex-end;
        }
      }
    `,
  ],
})
export class NavigationEditorComponent {
  private readonly cms = inject(CmsAdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly tabs: { value: Location; label: string }[] = [
    { value: 'HEADER', label: 'Header' },
    { value: 'FOOTER', label: 'Footer' },
    { value: 'FOOTER_LEGAL', label: 'Legal footer' },
  ];

  protected readonly location = signal<Location>('HEADER');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<NavItem[]>([]);
  protected readonly editing = signal<NavItem | null>(null);

  protected readonly topLevel = computed(() => this.items().filter((item) => !item.parentId));

  protected readonly form = this.fb.nonNullable.group({
    label: ['', [Validators.required, Validators.maxLength(60)]],
    url: [
      '',
      [
        Validators.required,
        Validators.pattern(/^(\/[a-z0-9\-/]*|https:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d\s\-()]+)$/i),
        Validators.maxLength(300),
      ],
    ],
    parentId: [''],
    sortOrder: [0, [Validators.min(0), Validators.max(999)]],
    visible: [true],
    openNewTab: [false],
  });

  constructor() {
    this.load('HEADER');
  }

  protected selectLocation(location: Location): void {
    if (this.location() === location) {
      return;
    }
    this.location.set(location);
    this.cancelEdit();
    this.load(location);
  }

  protected edit(item: NavItem): void {
    this.editing.set(item);
    this.form.setValue({
      label: item.label,
      url: item.url,
      parentId: item.parentId ? item.parentId.toString() : '',
      sortOrder: item.sortOrder,
      visible: item.visible,
      openNewTab: item.openNewTab,
    });
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.form.reset({
      label: '',
      url: '',
      parentId: '',
      sortOrder: 0,
      visible: true,
      openNewTab: false,
    });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      label: value.label,
      url: value.url,
      parentId: value.parentId ? Number(value.parentId) : null,
      sortOrder: value.sortOrder,
      visible: value.visible,
      openNewTab: value.openNewTab,
      location: this.location(),
    } as Partial<NavItem>;

    this.saving.set(true);
    const editing = this.editing();
    const request = editing
      ? this.cms.updateNavigation(editing.id, payload)
      : this.cms.createNavigation(payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(editing ? 'Item updated' : 'Item added');
        this.cancelEdit();
        this.load(this.location());
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Could not save the item', error.message);
      },
    });
  }

  protected move(index: number, delta: number): void {
    const list = [...this.items()];
    const target = index + delta;
    if (target < 0 || target >= list.length) {
      return;
    }
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    this.items.set(list);
    list.forEach((item, position) => {
      this.cms.updateNavigation(item.id, { sortOrder: position }).subscribe({
        error: (error: ApiError) => this.toast.error('Reorder failed', error.message),
      });
    });
  }

  protected async remove(item: NavItem): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: `Remove “${item.label}”?`,
      message: item.children.length
        ? 'Child items will also be removed from the menu.'
        : 'The link disappears from the public menu immediately.',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.cms.deleteNavigation(item.id).subscribe({
      next: () => {
        this.toast.success('Item removed');
        this.load(this.location());
      },
      error: (error: ApiError) => this.toast.error('Delete failed', error.message),
    });
  }

  private load(location: Location): void {
    this.loading.set(true);
    this.error.set(null);
    this.cms
      .navigation(location)
      .pipe(catchError(() => of([] as NavItem[])))
      .subscribe((items) => {
        this.loading.set(false);
        this.items.set(flatten(items));
      });
  }
}

/** Flattens the two-level tree into a display list, parents before their children. */
function flatten(items: NavItem[]): NavItem[] {
  const result: NavItem[] = [];
  for (const parent of items) {
    result.push(parent);
    for (const child of parent.children ?? []) {
      result.push({ ...child, parentId: child.parentId ?? parent.id });
    }
  }
  return result;
}
