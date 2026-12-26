import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { ReportDocument } from '../../../core/models/content.models';
import { CmsPageComponent } from '../cms-page/cms-page.component';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

/**
 * Financial transparency.
 *
 * Two content layers: the CMS narrative (policies, allocation approach) and the audited documents
 * themselves. There are no charts or percentages here because the platform does not hold
 * expenditure ledgers — publishing an invented allocation pie chart would be dishonest. The page
 * points to the audited statements instead.
 */
@Component({
  selector: 'app-financial-transparency',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    CmsPageComponent,
    PageHeroComponent,
    AlertComponent,
    ButtonComponent,
    SkeletonComponent,
  ],
  template: `
    <app-page-hero
      [listing]="true"
      eyebrow="Financial transparency"
      title="Where the money goes"
      subtitle="Audited statements, funding policy and the documents behind every figure we publish."
    />

    <div class="container section">
      <app-alert tone="info" title="Read the audited source">
        Summaries on this site are drawn from our published statements. If a summary and a statement
        ever disagree, the audited statement is authoritative.
      </app-alert>

      <div class="content-layout">
        <article class="content-layout__main">
          <app-cms-page slug="financial-transparency" [embedded]="true" [editorial]="true" />
        </article>

        <aside class="content-layout__aside" aria-labelledby="doc-heading">
          <h2 class="content-layout__aside-title" id="doc-heading">Financial documents</h2>
          @if (loading()) {
            <div
              class="doc-list"
              role="status"
              aria-busy="true"
              aria-label="Loading financial documents"
            >
              <app-skeleton height="4rem" radius="var(--radius-card)" />
              <app-skeleton height="4rem" radius="var(--radius-card)" />
            </div>
          } @else if (failed()) {
            <div class="doc-error">
              <app-alert tone="danger" title="Documents could not be loaded">
                Try again in a moment. The report library remains available.
              </app-alert>
              <app-button variant="ghost" (pressed)="loadDocuments()">Try again</app-button>
            </div>
          } @else {
            <ul class="doc-list">
              @for (doc of financeDocs(); track doc.id) {
                <li class="doc">
                  <a [href]="downloadUrl(doc.id)" class="doc__link">
                    <span class="doc__title">{{ doc.title }}</span>
                    <span class="doc__meta">
                      @if (doc.periodYear) {
                        <span>{{ doc.periodYear }}</span>
                      }
                      @if (doc.documentSizeBytes) {
                        <span>{{ doc.documentSizeBytes | number: '1.0-0' }} bytes</span>
                      }
                    </span>
                  </a>
                </li>
              } @empty {
                <li class="doc-list__empty">
                  Financial statements will be listed once approved for publication.
                </li>
              }
            </ul>
          }
          <app-button link="/annual-reports" variant="ghost" block>All reports</app-button>
        </aside>
      </div>
    </div>
  `,
  styles: [
    `
      .content-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 20rem;
        gap: clamp(24px, 4vw, 48px);
        align-items: start;
        margin-top: var(--space-6);
      }
      .content-layout__aside {
        position: sticky;
        top: 6.5rem;
        padding: var(--space-5);
        background: var(--surface-raised);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
      }
      .content-layout__aside-title {
        margin: 0 0 var(--space-3);
        font-size: var(--fs-body);
      }
      .doc-list {
        margin: 0 0 var(--space-4);
        padding: 0;
        list-style: none;
        display: grid;
        gap: var(--space-2);
      }
      .doc__link {
        display: grid;
        gap: var(--s-1);
        padding: var(--space-2) var(--space-3);
        border-radius: var(--radius-sm);
        background: var(--surface-muted);
        text-decoration: none;
      }
      .doc__link:hover {
        background: var(--brand-primary-soft);
      }
      .doc__title {
        font-size: var(--text-sm);
        font-weight: 550;
        color: var(--text-heading);
      }
      .doc__meta {
        display: flex;
        gap: var(--s-2);
        font-size: var(--text-xs);
        color: var(--text-faint);
      }
      .doc-list__empty {
        font-size: var(--text-xs);
        color: var(--text-faint);
        font-style: italic;
      }
      .doc-error {
        display: grid;
        justify-items: start;
        gap: var(--space-3);
        margin-bottom: var(--space-4);
      }
      @media (max-width: 900px) {
        .content-layout {
          grid-template-columns: minmax(0, 1fr);
        }
        .content-layout__aside {
          position: static;
        }
      }
    `,
  ],
})
export class FinancialTransparencyComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  /** Only financial statement and audit documents; not the full library. */
  protected readonly financeDocs = signal<ReportDocument[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  constructor() {
    this.seo.apply({
      title: 'Financial transparency',
      description:
        'How our funds are allocated, plus audited financial statements and audit reports available for download.',
      path: '/financial-transparency',
    });
    this.loadDocuments();
  }

  protected loadDocuments(): void {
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
        this.financeDocs.set(
          reports.filter((report) => ['FINANCIAL_STATEMENT', 'AUDIT'].includes(report.reportType)),
        );
        this.loading.set(false);
      });
  }

  downloadUrl(id: number): string {
    return this.content.reportDownloadUrl(id);
  }
}
