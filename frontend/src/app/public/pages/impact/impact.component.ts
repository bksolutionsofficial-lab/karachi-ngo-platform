import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { ReportDocument } from '../../../core/models/content.models';
import { CmsPageComponent } from '../cms-page/cms-page.component';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

/**
 * Our Impact.
 *
 * Deliberately shows only figures that exist in our published reports — there is no counter
 * component here that invents beneficiary numbers. The narrative is CMS-managed and the evidence
 * (annual reports) is linked from the live report library.
 */
@Component({
  selector: 'app-impact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CmsPageComponent, PageHeroComponent, CtaBandComponent, ButtonComponent],
  template: `
    <app-page-hero
      [listing]="true"
      eyebrow="Our impact"
      title="What changed, measured honestly"
      subtitle="We publish what our programmes achieved and what they did not. Read the detail in our reports rather than in a headline number."
    />

    <div class="container section">
      <div class="impact-grid">
        <article class="impact-grid__main">
          <app-cms-page slug="our-impact" [embedded]="true" [editorial]="true" />
        </article>

        <aside class="impact-grid__aside" aria-labelledby="impact-evidence">
          <h2 id="impact-evidence" class="impact-grid__aside-title">Evidence</h2>
          <p class="impact-grid__aside-note">
            Our annual reports contain audited financials, programme reach and lessons learned.
          </p>
          <ul class="evidence-list">
            @for (report of reports(); track report.id) {
              <li>
                <a [routerLink]="['/annual-reports']">
                  <span class="evidence-list__title">{{ report.title }}</span>
                  @if (report.periodYear) {
                    <span class="evidence-list__year">{{ report.periodYear }}</span>
                  }
                </a>
              </li>
            } @empty {
              <li class="evidence-list__empty">
                Reports will appear here once published by our team.
              </li>
            }
          </ul>
          <app-button link="/annual-reports" variant="ghost" block
            >Browse the report library</app-button
          >
        </aside>
      </div>
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Be part of it"
        title="Progress is funded, not assumed."
        body="Every verified contribution is recorded against a programme and reported publicly."
      />
    </div>
  `,
  styles: [
    `
      .impact-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 20rem;
        gap: clamp(24px, 4vw, 48px);
        align-items: start;
      }
      .impact-grid__aside {
        position: sticky;
        top: 6.5rem;
        padding: var(--space-5);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-card);
        background: var(--surface-raised);
      }
      .impact-grid__aside-title {
        margin: 0 0 var(--space-2);
        font-size: var(--fs-h4);
      }
      .impact-grid__aside-note {
        margin: 0 0 var(--space-4);
        font-size: var(--text-xs);
        line-height: 1.6;
        color: var(--text-muted);
      }
      .evidence-list {
        margin: 0 0 var(--space-4);
        padding: 0;
        list-style: none;
        display: grid;
        gap: var(--space-2);
      }
      .evidence-list a {
        display: flex;
        justify-content: space-between;
        gap: var(--space-2);
        padding: var(--space-2) var(--space-3);
        border-radius: var(--radius-sm);
        background: var(--surface-muted);
        font-size: var(--text-sm);
        text-decoration: none;
        color: var(--text-heading);
      }
      .evidence-list a:hover {
        background: var(--brand-primary-soft);
        color: var(--brand-primary-strong);
      }
      .evidence-list__year {
        color: var(--text-faint);
        font-variant-numeric: tabular-nums;
      }
      .evidence-list__empty {
        font-size: var(--text-xs);
        color: var(--text-faint);
        font-style: italic;
      }
      @media (max-width: 900px) {
        .impact-grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .impact-grid__aside {
          position: static;
        }
      }
    `,
  ],
})
export class ImpactComponent {
  private readonly content = inject(PublicContentService);
  protected readonly reports = signal<ReportDocument[]>([]);

  constructor() {
    this.content
      .reports('ANNUAL_REPORT')
      .pipe(catchError(() => of([] as ReportDocument[])))
      .subscribe((reports) => this.reports.set(reports.slice(0, 6)));
  }
}
