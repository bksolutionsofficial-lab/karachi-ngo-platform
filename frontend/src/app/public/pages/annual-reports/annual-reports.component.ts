import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { ReportDocument } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

interface ReportGroup {
  label: string;
  reports: ReportDocument[];
}

/**
 * Annual reports library.
 *
 * Downloads go through the API endpoint, which increments a download counter and streams the
 * stored file — the frontend never links directly to a storage path, so a private bucket stays
 * private and every download is attributable.
 */
@Component({
  selector: 'app-annual-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    PageHeroComponent,
    SkeletonComponent,
    EmptyStateComponent,
    AlertComponent,
    ButtonComponent,
    IconComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      eyebrow="Accountability"
      title="Annual reports & financial statements"
      subtitle="Our published record of what we set out to do, what we achieved and how we spent every rupee."
    />

    <div class="container section">
      <app-alert tone="info" title="Documents are published after board approval">
        Where a year's report is not listed, it has not yet been approved for publication. We do not
        publish draft figures.
      </app-alert>

      @if (loading()) {
        <div
          class="report-stack"
          role="status"
          aria-busy="true"
          aria-label="Loading annual reports"
        >
          <app-skeleton height="5rem" radius="var(--radius-card)" />
          <app-skeleton height="5rem" radius="var(--radius-card)" />
        </div>
      } @else if (failed()) {
        <div class="reports-error">
          <app-alert tone="danger" title="Reports could not be loaded">
            Check your connection and try again. No report data has been changed.
          </app-alert>
          <app-button variant="ghost" (pressed)="loadReports()">Try again</app-button>
        </div>
      } @else if (reports().length === 0) {
        <app-empty-state
          icon="document"
          title="No reports published yet"
          message="Once our board approves the current annual report it will appear here for download."
        />
      } @else {
        @for (group of groups(); track group.label) {
          @if (group.reports.length) {
            <section class="report-group" [attr.aria-labelledby]="'group-' + $index">
              <h2 class="report-group__title" [id]="'group-' + $index">{{ group.label }}</h2>
              <ul class="report-list">
                @for (report of group.reports; track report.id) {
                  <li class="report-row">
                    <span class="report-row__icon" aria-hidden="true"><app-icon name="document" /></span>
                    <div class="report-row__body">
                      <h3 class="report-row__title">{{ report.title }}</h3>
                      @if (report.description) {
                        <p class="report-row__description">{{ report.description }}</p>
                      }
                      <p class="report-row__meta">
                        @if (report.periodYear) {
                          <span>{{ report.periodYear }}</span>
                        }
                        @if (report.documentFilename) {
                          @if (report.periodYear) {
                            <span aria-hidden="true">·</span>
                          }
                          <span>{{ report.documentFilename }}</span>
                        }
                        @if (report.documentSizeBytes) {
                          @if (report.periodYear || report.documentFilename) {
                            <span aria-hidden="true">·</span>
                          }
                          <span>{{ report.documentSizeBytes | number: '1.0-0' }} bytes</span>
                        }
                        @if (
                          report.periodYear || report.documentFilename || report.documentSizeBytes
                        ) {
                          <span aria-hidden="true">·</span>
                        }
                        <span>{{ report.downloadCount | number }} downloads</span>
                      </p>
                    </div>
                    <a class="report-row__download" [href]="downloadUrl(report.id)">
                      Download
                      <span class="sr-only">{{ report.title }}</span>
                      <span aria-hidden="true">↓</span>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
        }
      }
    </div>
  `,
  styles: [
    `
      .report-stack {
        display: grid;
        gap: var(--space-3);
        margin-top: var(--space-5);
      }
      .reports-error {
        display: grid;
        justify-items: start;
        gap: var(--space-3);
      }
      .report-group {
        margin-top: var(--space-7);
      }
      .report-group:first-of-type {
        margin-top: var(--space-6);
      }
      .report-group__title {
        margin: 0 0 var(--space-3);
        font-size: var(--fs-h3);
      }
      .report-list {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: var(--space-3);
      }
      .report-row {
        display: flex;
        align-items: flex-start;
        gap: var(--space-4);
        padding: var(--space-4) var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .report-row__icon {
        display: grid;
        place-items: center;
        flex: none;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: var(--radius-control);
        background: var(--surface-muted);
        font-size: var(--fs-small);
      }
      .report-row__body {
        flex: 1;
        min-width: 0;
      }
      .report-row__title {
        margin: 0;
        font-family: var(--font-body);
        font-size: var(--text-md);
        overflow-wrap: anywhere;
        text-wrap: pretty;
      }
      .report-row__description {
        margin: var(--s-1) 0 0;
        font-size: var(--text-sm);
        color: var(--text-muted);
      }
      .report-row__meta {
        display: flex;
        flex-wrap: wrap;
        gap: var(--s-2);
        margin: var(--space-2) 0 0;
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
      .report-row__download {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 0.3em;
        align-self: center;
        padding: var(--s-2) var(--s-4);
        border-radius: var(--radius-pill);
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
        font-size: var(--text-sm);
        font-weight: 600;
        text-decoration: none;
      }
      .report-row__download:hover {
        background: var(--brand-primary);
        color: var(--text-inverse);
      }
      @media (max-width: 640px) {
        .report-row {
          flex-wrap: wrap;
        }
        .report-row__download {
          margin-left: calc(var(--s-10) + var(--space-4));
        }
      }
    `,
  ],
})
export class AnnualReportsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly reports = signal<ReportDocument[]>([]);

  protected readonly groups = computed<ReportGroup[]>(() => {
    const labels: [string, string[]][] = [
      ['Annual reports', ['ANNUAL_REPORT']],
      ['Financial statements & audits', ['FINANCIAL_STATEMENT', 'AUDIT']],
      ['Policies', ['POLICY']],
      ['Other publications', ['OTHER']],
    ];
    return labels.map(([label, types]) => ({
      label,
      reports: this.reports().filter((report) => types.includes(report.reportType)),
    }));
  });

  constructor() {
    this.seo.apply({
      title: 'Annual reports',
      description:
        'Download our annual reports, financial statements and audit documents. Published after board approval.',
      path: '/annual-reports',
    });
    this.loadReports();
  }

  protected loadReports(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.content
      .reports()
      .pipe(
        catchError(() => {
          this.failed.set(true);
          return of([] as ReportDocument[]);
        }),
      )
      .subscribe((reports) => {
        this.reports.set(reports);
        this.loading.set(false);
      });
  }

  downloadUrl(id: number): string {
    return this.content.reportDownloadUrl(id);
  }
}
