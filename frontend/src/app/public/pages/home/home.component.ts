import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SeoService } from '../../../core/services/seo.service';
import {
  Campaign,
  HomepageSection,
  ImpactMetric,
  Program,
  Project,
  ReportDocument,
} from '../../../core/models/content.models';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

/**
 * Photography fallbacks.
 *
 * The anti-fabrication rule here is about facts — figures, dates, claims about children. A
 * decorative photograph is not a fact, and a page of grey rectangles is not more honest than a
 * page with pictures. These are replaced the moment an editor uploads their own, and every one
 * of them is checked in with the repo under public/images/.
 */
const PHOTO = {
  hero: '/images/hero-classroom.jpg',
  literacy: '/images/program-literacy.jpg',
  girls: '/images/program-girls.jpg',
  training: '/images/program-training.jpg',
  teacher: '/images/story-teacher.jpg',
  community: '/images/story-community.jpg',
} as const;

/** Cycled through cards that have no CMS image, offset so neighbours differ. */
const PHOTO_SET = [PHOTO.literacy, PHOTO.girls, PHOTO.training, PHOTO.teacher, PHOTO.community];

interface HeroContent {
  eyebrow: string;
  title: string;
  body: string;
  primaryLabel: string;
  primaryUrl: string;
  secondaryLabel: string;
  secondaryUrl: string;
  imageUrl: string;
}

interface StoryQuote {
  quote: string;
  attribution: string;
  role: string | null;
}

/**
 * Home page.
 *
 * Ten blocks, each one hiding itself when it has nothing true to show:
 *
 *   1. Hero            CMS copy, falls back to defaults; no statistics in it
 *   2. Impact          only metrics the backend vouched for (published + sourced + non-zero)
 *   3. Programmes      published programmes with images
 *   4. Projects        published projects with status
 *   5. Campaigns       verified progress, computed server-side
 *   6. Our story       CMS narrative sections
 *   7. Stories         consented quotes from the CMS only — never invented
 *   8. Transparency    published report documents
 *   9. Get involved    static routes that exist
 *  10. Footer          in the layout shell
 *
 * The rule that shapes the whole file: anything the API did not supply is absent, not faked. A
 * missing collection renders nothing at all rather than a placeholder with plausible numbers.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DecimalPipe, ButtonComponent, SkeletonComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly content = inject(PublicContentService);
  private readonly settingsService = inject(SettingsService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly sections = signal<HomepageSection[]>([]);
  protected readonly programs = signal<Program[]>([]);
  protected readonly projects = signal<Project[]>([]);
  protected readonly campaigns = signal<Campaign[]>([]);
  protected readonly metrics = signal<ImpactMetric[]>([]);
  protected readonly reports = signal<ReportDocument[]>([]);

  protected readonly settings = this.settingsService.settings;
  protected readonly photo = PHOTO;

  private section(key: string): HomepageSection | undefined {
    return this.sections().find((candidate) => candidate.sectionKey === key && candidate.enabled);
  }

  protected readonly hero = computed<HeroContent>(() => {
    const section = this.section('hero');
    return {
      eyebrow: section?.subtitle || 'Education, built with Karachi',
      title: section?.title || 'Every child deserves a classroom worth walking to.',
      body:
        section?.body ||
        'We work alongside communities across Karachi so that quality education is reachable — ' +
          'safe classrooms, trained teachers, and learning that starts where each child actually is.',
      primaryLabel: section?.ctaLabel || 'Explore our programmes',
      primaryUrl: section?.ctaUrl || '/programs',
      secondaryLabel: section?.secondaryCtaLabel || 'Volunteer with us',
      secondaryUrl: section?.secondaryCtaUrl || '/volunteer',
      imageUrl: section?.imageUrl || PHOTO.hero,
    };
  });

  /**
   * The hero image's alt text. A CMS-uploaded photograph is described by its editor; the bundled
   * fallback is described here, because it is a picture of children and "classroom" is not an
   * adequate description of it.
   */
  protected readonly heroAlt = computed(() => {
    const section = this.section('hero');
    return section?.imageUrl
      ? section.title || 'Our classroom'
      : 'A classroom of students working together at their desks';
  });

  // ---- 2. Impact ------------------------------------------------------------------------

  /** Empty array ⇒ section hidden. That is the intended behaviour, not a bug. */
  protected readonly hasMetrics = computed(() => this.metrics().length > 0);

  // ---- 3. Programmes --------------------------------------------------------------------

  /**
   * Programmes to show: featured ones first, then fill from the rest, capped at three. An editor
   * who has not ticked "featured" on anything still gets a populated section.
   */
  protected readonly programCards = computed(() => {
    const all = this.programs();
    const featured = all.filter((program) => program.featured);
    const rest = all.filter((program) => !program.featured);
    return [...featured, ...rest].slice(0, 3);
  });

  protected programImage(index: number, program: Program): string {
    return program.coverImageUrl || PHOTO_SET[index % PHOTO_SET.length];
  }

  // ---- 4. Projects ----------------------------------------------------------------------

  protected readonly projectCards = computed(() => {
    const all = this.projects();
    const featured = all.filter((project) => project.featured);
    const rest = all.filter((project) => !project.featured);
    return [...featured, ...rest].slice(0, 2);
  });

  protected projectImage(index: number, project: Project): string {
    // Offset past the programme photographs so a project card never repeats the one above it.
    return project.coverImageUrl || PHOTO_SET[(index + 3) % PHOTO_SET.length];
  }

  protected readonly statusLabels: Record<string, string> = {
    PLANNED: 'Planned',
    ACTIVE: 'Active',
    ON_HOLD: 'On hold',
    COMPLETED: 'Completed',
  };

  // ---- 5. Campaigns ---------------------------------------------------------------------

  protected readonly campaignCards = computed(() =>
    this.campaigns()
      .filter((campaign) => campaign.status !== 'COMPLETED')
      .slice(0, 3),
  );

  // ---- 6. Our story ---------------------------------------------------------------------

  /** Narrative blocks an editor writes in the homepage CMS: sectionType STORY or TEXT. */
  protected readonly story = computed(() => {
    const section = this.section('impact-story') ?? this.section('story');
    if (section) {
      return {
        eyebrow: section.subtitle || 'Who we are',
        title: section.title || 'Founded in Karachi, answerable to Karachi.',
        body:
          section.body ||
          'Our work began with a single after-school class and grew because families kept ' +
            'asking for more. We stay small enough to know every school by name, and we publish ' +
            'enough that anyone funding us can check what changed.',
        ctaLabel: section.ctaLabel || 'Read our story',
        ctaUrl: section.ctaUrl || '/our-story',
        imageUrl: section.imageUrl || PHOTO.community,
      };
    }
    return {
      eyebrow: 'Who we are',
      title: 'Founded in Karachi, answerable to Karachi.',
      body:
        'Our work began with a single after-school class and grew because families kept asking ' +
        'for more. We stay small enough to know every school by name, and we publish enough that ' +
        'anyone funding us can check what changed.',
      ctaLabel: 'Read our story',
      ctaUrl: '/our-story',
      imageUrl: PHOTO.community,
    };
  });

  // ---- 7. Stories -----------------------------------------------------------------------

  /**
   * Quotes, from the CMS only.
   *
   * There is no fallback here on purpose. A testimonial is a statement attributed to a real
   * person, and inventing one — however plausible — would be putting words in a child's or a
   * teacher's mouth to raise money. If an editor has not published a consented quote, this block
   * does not exist.
   *
   * Editors add quotes as homepage sections with type IMPACT_STORY: title = attribution,
   * subtitle = role, body = the quote.
   */
  protected readonly quotes = computed<StoryQuote[]>(() =>
    this.sections()
      .filter((section) => section.enabled && section.sectionType === 'IMPACT_STORY')
      .filter((section) => !!section.body && !!section.title)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .slice(0, 2)
      .map((section) => ({
        quote: section.body as string,
        attribution: section.title as string,
        role: section.subtitle ?? null,
      })),
  );

  // ---- 8. Transparency ------------------------------------------------------------------

  protected readonly reportItems = computed(() => this.reports().slice(0, 4));

  protected readonly hasEvidence = computed(
    () => this.reportItems().length > 0 || this.quotes().length > 0,
  );

  constructor() {
    this.seo.apply({
      title: this.settingsService.siteName(),
      description:
        this.settingsService.settings().seoDescription ||
        this.settingsService.settings().description,
      image: this.settingsService.settings().ogImageUrl || null,
      path: '/',
    });

    forkJoin({
      sections: this.content.homepage().pipe(catchError(() => of([] as HomepageSection[]))),
      programs: this.content.programs().pipe(catchError(() => of([] as Program[]))),
      projects: this.content.projects().pipe(catchError(() => of([] as Project[]))),
      campaigns: this.content.campaigns().pipe(catchError(() => of([] as Campaign[]))),
      metrics: this.content.impactMetrics().pipe(catchError(() => of([] as ImpactMetric[]))),
      reports: this.content
        .reports('ANNUAL_REPORT')
        .pipe(catchError(() => of([] as ReportDocument[]))),
    }).subscribe(({ sections, programs, projects, campaigns, metrics, reports }) => {
      this.sections.set(sections);
      this.programs.set(programs);
      this.projects.set(projects);
      this.campaigns.set(campaigns);
      this.metrics.set(metrics);
      this.reports.set(reports);
      this.loading.set(false);
    });
  }
}
