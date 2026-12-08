import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ApiService } from '../../../core/services/api.service';
import { ApiError } from '../../../core/models/api.models';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { FormFieldComponent } from '../../../shared/components/form-field/form-field.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';

interface MetricRow {
  id: number;
  metricKey: string;
  label: string;
  value: number;
  unit: string | null;
  description: string | null;
  source: string | null;
  verifiedOn: string | null;
  sortOrder: number;
  published: boolean;
  publiclyVisible: boolean;
}

/**
 * Impact metric editor — the four counters above the fold on the homepage.
 *
 * The screen is built around one idea: a number is only publishable when somebody can say where
 * it came from. `source` is therefore required for the form to activate the publish control, and
 * a metric that is published without a source shows a warning rather than a green tick. Rows the
 * public site will not show are labelled as such, so an editor can tell "saved" from "live".
 */
@Component({
  selector: 'app-impact-metrics-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    DecimalPipe,
    ButtonComponent,
    FormFieldComponent,
    AlertComponent,
    SkeletonComponent,
    BadgeComponent,
  ],
  template: `
    <section class="impact-editor" aria-labelledby="impact-editor-title">
      <header class="impact-editor__head">
        <div>
          <p class="impact-editor__eyebrow">Homepage</p>
          <h2 class="impact-editor__title" id="impact-editor-title">Impact metrics</h2>
          <p class="impact-editor__note">
            The counters in the "At a glance" band. A metric appears on the public site only when it
            is published, has a source, and has a value above zero — an unverified number is hidden
            rather than shown as a placeholder.
          </p>
        </div>
        <app-button size="sm" variant="ghost" (pressed)="startCreate()">Add metric</app-button>
      </header>

      @if (error()) {
        <app-alert tone="danger" title="Metrics could not be loaded">{{ error() }}</app-alert>
      }

      @if (loading()) {
        <app-skeleton height="9rem" radius="var(--radius-card)" />
        <app-skeleton height="9rem" radius="var(--radius-card)" />
      } @else {
        @if (formOpen()) {
          <form class="metric-form" [formGroup]="form" (ngSubmit)="save()">
            <div class="metric-form__head">
              <h3>{{ editingId() ? 'Edit metric' : 'New metric' }}</h3>
              <button type="button" class="link-button" (click)="cancel()">Cancel</button>
            </div>

            <div class="row row--two">
              <app-form-field
                label="Key"
                inputId="metric-key"
                hint="Lower-case, stable. Used in the API."
              >
                <input
                  id="metric-key"
                  type="text"
                  formControlName="metricKey"
                  placeholder="students"
                />
              </app-form-field>
              <app-form-field
                label="Label"
                inputId="metric-label"
                hint="What the visitor reads above the number."
              >
                <input
                  id="metric-label"
                  type="text"
                  formControlName="label"
                  placeholder="Students supported"
                />
              </app-form-field>
            </div>

            <div class="row row--three">
              <app-form-field label="Value" inputId="metric-value">
                <input id="metric-value" type="number" min="0" formControlName="value" />
              </app-form-field>
              <app-form-field
                label="Unit"
                inputId="metric-unit"
                hint="Optional: students, schools."
              >
                <input id="metric-unit" type="text" formControlName="unit" />
              </app-form-field>
              <app-form-field label="Order" inputId="metric-order">
                <input id="metric-order" type="number" formControlName="sortOrder" />
              </app-form-field>
            </div>

            <app-form-field
              label="Source"
              inputId="metric-source"
              hint="Required before the number can appear publicly — an annual report, a register, a survey."
            >
              <input
                id="metric-source"
                type="text"
                formControlName="source"
                placeholder="Annual report 2025, p.14"
              />
            </app-form-field>

            <div class="row row--two">
              <app-form-field
                label="Verified on"
                inputId="metric-verified"
                hint="When this was last checked against the source."
              >
                <input id="metric-verified" type="date" formControlName="verifiedOn" />
              </app-form-field>
              <app-form-field
                label="Note"
                inputId="metric-description"
                hint="Optional context, not shown publicly."
              >
                <input id="metric-description" type="text" formControlName="description" />
              </app-form-field>
            </div>

            <label class="switch">
              <input type="checkbox" formControlName="published" />
              <span>Published on the public homepage</span>
            </label>

            @if (publishBlocked()) {
              <p class="metric-form__warning" role="status">
                Add a source and a value above zero before publishing — otherwise the homepage will
                hide this metric.
              </p>
            }

            <div class="metric-form__actions">
              <app-button type="submit" size="sm" [loading]="saving()">
                {{ editingId() ? 'Save changes' : 'Create metric' }}
              </app-button>
            </div>
          </form>
        }

        @if (metrics().length) {
          <ul class="metric-list" role="list">
            @for (metric of metrics(); track metric.id) {
              <li
                class="metric-row"
                [class.metric-row--draft]="!(metric.published && metric.source && metric.value > 0)"
              >
                <div class="metric-row__main">
                  <span class="metric-row__key">{{ metric.metricKey }}</span>
                  <span class="metric-row__label">{{ metric.label }}</span>
                  <span class="metric-row__value">{{ metric.value | number }}</span>
                  @if (metric.unit) {
                    <span class="metric-row__unit">{{ metric.unit }}</span>
                  }
                </div>

                <div class="metric-row__meta">
                  @if (metric.source) {
                    <span class="metric-row__source">Source: {{ metric.source }}</span>
                  } @else {
                    <span class="metric-row__nosource">No source recorded</span>
                  }
                  @if (metric.verifiedOn) {
                    <span>{{ metric.verifiedOn | date: 'mediumDate' }}</span>
                  }
                </div>

                <div class="metric-row__status">
                  @if (metric.published && metric.source && metric.value > 0) {
                    <app-badge tone="success" label="Live" />
                  } @else {
                    <app-badge tone="neutral" label="Hidden" />
                  }
                </div>

                <div class="metric-row__actions">
                  <button type="button" class="link-button" (click)="edit(metric)">Edit</button>
                  <button
                    type="button"
                    class="link-button link-button--danger"
                    (click)="remove(metric)"
                  >
                    Delete
                  </button>
                </div>
              </li>
            }
          </ul>
        } @else {
          <p class="metric-empty">
            No metrics yet. The homepage hides the impact band until at least one is published with
            a source.
          </p>
        }
      }
    </section>
  `,
  styles: [
    `
      .impact-editor {
        padding: var(--space-5);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        background: var(--surface-raised);
      }
      .impact-editor__head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--space-3);
        margin-bottom: var(--space-5);
        padding-bottom: var(--space-4);
        border-bottom: 1px solid var(--border-hairline);
      }
      .impact-editor__eyebrow {
        margin: 0;
        font-size: 0.62rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--text-faint);
      }
      .impact-editor__title {
        margin: var(--space-1) 0 0;
        font-size: 1.15rem;
      }
      .impact-editor__note {
        max-width: 52ch;
        margin: var(--space-2) 0 0;
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .metric-form {
        display: grid;
        gap: var(--space-3);
        padding: var(--space-4);
        margin-bottom: var(--space-5);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-control);
        background: var(--surface-muted);
      }
      .metric-form__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-3);
      }
      .metric-form__head h3 {
        margin: 0;
        font-size: 0.95rem;
      }
      .metric-form__warning {
        margin: 0;
        padding: var(--space-2) var(--space-3);
        border-radius: var(--radius-sm);
        background: var(--warning-soft);
        color: var(--warning);
        font-size: var(--text-xs);
      }
      .metric-form__actions {
        display: flex;
        justify-content: flex-end;
      }
      .row {
        display: grid;
        gap: var(--space-3);
      }
      .row--two {
        grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
      }
      .row--three {
        grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr));
      }
      .switch {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        font-size: var(--text-sm);
        color: var(--text-heading);
      }
      .link-button {
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--brand-primary);
        cursor: pointer;
      }
      .link-button:hover {
        text-decoration: underline;
      }
      .link-button--danger {
        color: var(--danger);
      }
      .link-button:focus-visible {
        outline: none;
        box-shadow: var(--focus-ring);
        border-radius: var(--radius-sm);
      }
      .metric-list {
        display: grid;
        gap: var(--space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .metric-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto auto;
        align-items: center;
        gap: var(--space-2) var(--space-4);
        padding: var(--space-3) var(--space-4);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-control);
      }
      .metric-row--draft {
        background: var(--surface-muted);
      }
      .metric-row__main {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: var(--space-2);
        min-width: 0;
      }
      .metric-row__key {
        font-family: var(--font-mono);
        font-size: 0.66rem;
        font-weight: 700;
        padding: 0.1rem 0.35rem;
        border-radius: var(--radius-sm);
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
      }
      .metric-row__label {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--text-strong);
        overflow-wrap: anywhere;
      }
      .metric-row__value {
        font-family: var(--font-display);
        font-size: 1.1rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--brand-primary);
      }
      .metric-row__unit {
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
      .metric-row__meta {
        grid-column: 1 / -1;
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-1) var(--space-3);
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
      .metric-row__source {
        overflow-wrap: anywhere;
      }
      .metric-row__nosource {
        color: var(--warning);
        font-weight: 600;
      }
      .metric-row__actions {
        display: flex;
        gap: var(--space-3);
      }
      .metric-empty {
        margin: 0;
        padding: var(--space-4);
        border: 1px dashed var(--border-strong);
        border-radius: var(--radius-control);
        font-size: var(--text-sm);
        color: var(--text-faint);
      }
      @media (max-width: 640px) {
        .metric-row {
          grid-template-columns: minmax(0, 1fr);
        }
        .metric-row__actions {
          justify-content: flex-start;
        }
      }
    `,
  ],
})
export class ImpactMetricsEditorComponent {
  private readonly api = inject(ApiService);
  private readonly publicContent = inject(PublicContentService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly metrics = signal<MetricRow[]>([]);
  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    metricKey: ['', [Validators.required, Validators.pattern(/^[a-z][a-z0-9_-]*$/)]],
    label: ['', Validators.required],
    value: [0, [Validators.required, Validators.min(0)]],
    unit: [''],
    description: [''],
    source: [''],
    verifiedOn: [''],
    sortOrder: [0],
    published: [false],
  });

  /**
   * Publishing is allowed by the form regardless — the backend records intent faithfully — but
   * the editor is told plainly that the site will hide the row. Blocking the save instead would
   * lose a half-finished entry when an editor steps away to find the report page number.
   */
  protected readonly publishBlocked = computed(() => {
    const form = this.form;
    return (
      form.controls.published.value &&
      (!form.controls.source.value.trim() || form.controls.value.value <= 0)
    );
  });

  constructor() {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .get<MetricRow[]>('/admin/impact')
      .pipe(
        catchError((err: ApiError) => {
          this.error.set(err.message);
          return of([] as MetricRow[]);
        }),
      )
      .subscribe((rows) => {
        this.metrics.set(rows);
        this.loading.set(false);
      });
  }

  protected startCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      metricKey: '',
      label: '',
      value: 0,
      unit: '',
      description: '',
      source: '',
      verifiedOn: '',
      sortOrder: this.metrics().length * 10,
      published: false,
    });
    this.formOpen.set(true);
  }

  protected edit(metric: MetricRow): void {
    this.editingId.set(metric.id);
    this.form.reset({
      metricKey: metric.metricKey,
      label: metric.label,
      value: metric.value,
      unit: metric.unit ?? '',
      description: metric.description ?? '',
      source: metric.source ?? '',
      verifiedOn: metric.verifiedOn ?? '',
      sortOrder: metric.sortOrder,
      published: metric.published,
    });
    this.formOpen.set(true);
  }

  protected cancel(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = this.form.getRawValue();
    const id = this.editingId();
    this.saving.set(true);

    const request = id
      ? this.api.put<MetricRow>(`/admin/impact/${id}`, payload)
      : this.api.post<MetricRow>('/admin/impact', payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        // The public service caches in-flight responses; a metric change must not be shadowed
        // by a stale copy of the homepage payload.
        this.publicContent.invalidate();
        this.toast.success(id ? 'Metric updated' : 'Metric created');
        this.load();
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.toast.error(err.message || 'Could not save the metric');
      },
    });
  }

  protected async remove(metric: MetricRow): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: `Delete “${metric.label}”?`,
      message: 'The metric will be removed from the homepage. This cannot be undone.',
      confirmLabel: 'Delete metric',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.api.delete(`/admin/impact/${metric.id}`).subscribe({
      next: () => {
        this.publicContent.invalidate();
        this.toast.success('Metric deleted');
        this.load();
      },
      error: (err: ApiError) => this.toast.error(err.message || 'Could not delete the metric'),
    });
  }
}
