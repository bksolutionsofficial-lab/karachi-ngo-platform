import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SeoService } from '../../../core/services/seo.service';
import { Program } from '../../../core/models/content.models';
import { PageHeroComponent } from '../../components/page-hero/page-hero.component';
import {
  ContentCardComponent,
  ContentCardData,
} from '../../components/content-card/content-card.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

/** Programmes index. */
@Component({
  selector: 'app-programs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeroComponent,
    ContentCardComponent,
    CtaBandComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-hero
      eyebrow="Programmes"
      title="The work, in detail"
      subtitle="Each programme addresses one barrier that keeps children out of a good school — and is designed to be measured."
    />

    <div class="container section">
      @if (loading()) {
        <div class="grid-3">
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
        </div>
      } @else if (cards().length === 0) {
        <app-empty-state
          icon="📘"
          title="No programmes published yet"
          message="Our team is preparing programme details. Please check back, or contact us to learn what we are working on."
        />
      } @else {
        <div class="grid-3">
          @for (card of cards(); track card.link) {
            <app-content-card [data]="card" />
          }
        </div>
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Support"
        title="Fund a programme, not a poster."
        body="Contributions are recorded against specific programme costs — teaching, materials and training."
      />
    </div>
  `,
  styles: [
    `
      .grid-3 {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(1rem, 2.5vw, 1.75rem);
      }
      @media (max-width: 980px) {
        .grid-3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .grid-3 {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProgramsComponent {
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly programs = signal<Program[]>([]);

  protected readonly cards = computed<ContentCardData[]>(() =>
    this.programs().map((program) => ({
      title: program.title,
      summary: program.shortDescription,
      imageUrl: program.coverImageUrl,
      link: `/programs/${program.slug}`,
      eyebrow: 'Programme',
    })),
  );

  constructor() {
    this.seo.apply({
      title: 'Programmes',
      description:
        'Education programmes run by our team across Karachi — foundational literacy, teacher training, learning materials and school infrastructure.',
      path: '/programs',
    });
    this.content
      .programs()
      .pipe(catchError(() => of([] as Program[])))
      .subscribe((programs) => {
        this.programs.set(programs);
        this.loading.set(false);
      });
  }
}
