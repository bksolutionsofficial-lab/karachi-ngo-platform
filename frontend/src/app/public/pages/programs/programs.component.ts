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
import { withPhoto } from '../../utils/photo-fallback';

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
      [listing]="true"
      eyebrow="Programmes"
      title="Our programmes"
      subtitle="Explore education, skills, inclusion and community development programmes across Sindh."
    />

    <div class="container section listing-section">
      @if (loading()) {
        <div class="listing-grid">
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
          <app-skeleton height="19rem" radius="var(--radius-lg)" />
        </div>
      } @else if (cards().length === 0) {
        <app-empty-state
          icon="book"
          title="No programmes published yet"
          message="Our team is preparing programme details. Please check back, or contact us to learn what we are working on."
        />
      } @else {
        <div class="listing-heading">
          <h2>Explore programmes</h2>
          <p class="listing-count" role="status">{{ cards().length }} programmes</p>
        </div>
        <div class="listing-grid">
          @for (card of cards(); track card.link; let i = $index) {
            <app-content-card [data]="card" [eager]="i < 3" />
          }
        </div>
      }
    </div>

    <div class="container">
      <app-cta-band
        eyebrow="Support"
        title="Support our programmes"
        body="Contributions are recorded against specific programme costs — teaching, materials and training."
      />
    </div>
  `,
  styles: [``],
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
      // The programme's own photograph if an editor uploaded one, otherwise a photograph
      // that ships with the site. Without this the index was a grid of grey placeholder
      // icons, because no programme has a cover image yet.
      ...withPhoto(program, program.title),
      link: `/programs/${program.slug}`,
      ctaLabel: 'Learn more',
    })),
  );

  constructor() {
    this.seo.apply({
      title: 'Programmes',
      description:
        'Education, skills, inclusion and community development programmes across Sindh.',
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
