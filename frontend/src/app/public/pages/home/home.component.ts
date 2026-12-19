import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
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
  NewsArticle,
  Program,
  Project,
  ReportDocument,
} from '../../../core/models/content.models';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { PHOTO, PHOTO_ALT, fallbackPhoto, withPhoto } from '../../utils/photo-fallback';

/**
 * The hero's photographs, in slide order.
 *
 * The classroom is first because it was the single hero image before the slideshow existed.
 * Each slide gets its own picture: one photograph crossfading into itself hides the rotation,
 * which is the entire point of the arrows and dots. The alt text is looked up rather than
 * written twice, so a changed file cannot leave a stale description behind.
 */
const HERO_PHOTO_SET = [PHOTO.hero, PHOTO.girls, PHOTO.training];

/**
 * How long each hero slide stays up.
 *
 * Kept as a named constant rather than a literal in the interval, because it appears in the
 * copy in the admin editor's hint and in the docs, and three copies of `3000` drift.
 */
const HERO_INTERVAL_MS = 7000;

interface HeroSlide {
  id: number;
  eyebrow: string;
  title: string;
  body: string;
  primaryLabel: string;
  primaryUrl: string;
  secondaryLabel: string;
  secondaryUrl: string;
  imageUrl: string;
  imageAlt: string;
}

interface StoryQuote {
  quote: string;
  attribution: string;
  role: string | null;
}

/**
 * Home page.
 *
 * Homepage sections are data-aware: CMS copy and published records render only when present;
 * the neutral hero fallback keeps an empty installation usable without inventing achievements.
 * The ordering is authored in the template so the meaning reads clearly on desktop and mobile.
 *
 * The rule that shapes the whole file: anything the API did not supply is absent, not faked. A
 * missing collection renders nothing at all rather than a placeholder with plausible numbers.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    ButtonComponent,
    SkeletonComponent,
    IconComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnDestroy {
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
  protected readonly news = signal<NewsArticle[]>([]);

  protected readonly settings = this.settingsService.settings;
  protected readonly photo = PHOTO;

  private section(key: string): HomepageSection | undefined {
    return this.sections().find((candidate) => candidate.sectionKey === key && candidate.enabled);
  }

  /**
   * Every enabled HERO section, in the order an editor set.
   *
   * This used to read the one key `hero`. The table always allowed more — `section_key` is
   * unique, `section_type` is not — so a second and third row of type HERO were always
   * legal; the page simply never looked for them. Reading the type instead of the key means
   * adding a slide is an editorial decision, not a deployment.
   *
   * If no HERO row is enabled the page still needs a headline, so the bundled default is
   * returned as a single slide. A blank top of homepage is not a design.
   */
  protected readonly heroSlides = computed<HeroSlide[]>(() => {
    const heroes = this.sections()
      .filter((section) => section.sectionType === 'HERO' && section.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const configuredHeroes = heroes.filter((section) => !!section.title?.trim());
    const slideSource = configuredHeroes.length ? configuredHeroes : [];

    if (slideSource.length === 0) {
      return [
        {
          id: 0,
          eyebrow: 'Sindh Desert Development Organization',
          title: 'Education programmes and public information.',
          body: 'Explore published programmes, projects and information from SDDO.',
          primaryLabel: 'Support our mission',
          primaryUrl: '/donation-information',
          secondaryLabel: 'Explore our work',
          secondaryUrl: '/programs',
          imageUrl: PHOTO.hero,
          imageAlt: PHOTO_ALT[PHOTO.hero],
        },
      ];
    }

    return slideSource.map((section, index) => ({
      id: section.id,
      eyebrow: section.subtitle?.trim() || 'Sindh Desert Development Organization',
      title: section.title as string,
      body: section.body?.trim() || '',
      primaryLabel: section.ctaLabel || 'Support our mission',
      primaryUrl: section.ctaUrl || '/donation-information',
      secondaryLabel: section.secondaryCtaLabel || 'Explore our work',
      secondaryUrl: section.secondaryCtaUrl || '/programs',
      imageUrl: section.imageUrl || HERO_PHOTO_SET[index % HERO_PHOTO_SET.length],
      imageAlt: section.imageUrl ? '' : PHOTO_ALT[HERO_PHOTO_SET[index % HERO_PHOTO_SET.length]],
    }));
  });

  /** The visible slide. One slide means no timer and no controls. */
  protected readonly activeSlide = signal(0);
  protected readonly slideCount = computed(() => this.heroSlides().length);
  protected readonly hasSlides = computed(() => this.slideCount() > 1);

  protected readonly currentSlide = computed(
    () => this.heroSlides()[this.activeSlide()] ?? this.heroSlides()[0],
  );

  protected goToSlide(index: number): void {
    const count = this.slideCount();
    if (count === 0) return;
    this.activeSlide.set(((index % count) + count) % count);
    this.restartAutoplay();
  }

  protected nextSlide(): void {
    this.goToSlide(this.activeSlide() + 1);
  }

  protected previousSlide(): void {
    this.goToSlide(this.activeSlide() - 1);
  }

  private touchStartX: number | null = null;

  protected onTouchStart(event: TouchEvent): void {
    this.pauseAutoplay();
    this.touchStartX = event.changedTouches.item(0)?.clientX ?? null;
  }

  protected onTouchEnd(event: TouchEvent): void {
    const startX = this.touchStartX;
    const endX = event.changedTouches.item(0)?.clientX;
    this.touchStartX = null;
    if (startX !== null && endX !== undefined) {
      const delta = endX - startX;
      if (Math.abs(delta) >= 48) {
        delta < 0 ? this.nextSlide() : this.previousSlide();
      }
    }
    this.resumeAutoplay();
  }

  /**
   * Autoplay, paused whenever a person is interacting.
   *
   * WCAG 2.2.2 asks that anything moving for more than five seconds can be paused; the
   * hover/focus pause plus the explicit controls satisfy that. It also stops on
   * `prefers-reduced-motion`, where an auto-advancing headline is exactly the motion the
   * setting exists to suppress.
   */
  private autoplayHandle: ReturnType<typeof setInterval> | null = null;
  private readonly motionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  protected readonly reducedMotion = signal(this.motionQuery?.matches ?? false);

  protected readonly autoplayPaused = signal(false);
  protected readonly interactionPaused = signal(false);

  private startOrStopAutoplay(): void {
    this.stopAutoplay();
    if (
      !this.hasSlides() ||
      this.autoplayPaused() ||
      this.interactionPaused() ||
      this.reducedMotion()
    )
      return;
    // Keep each editorial slide on screen long enough to read. A visible pause/play control
    // provides direct control for people who do not use hover or keyboard focus.
    this.autoplayHandle = setInterval(() => {
      this.activeSlide.update((current) => (current + 1) % this.slideCount());
    }, HERO_INTERVAL_MS);
  }

  private stopAutoplay(): void {
    if (this.autoplayHandle !== null) {
      clearInterval(this.autoplayHandle);
      this.autoplayHandle = null;
    }
  }

  /** A manual interaction resets the clock, so a click never causes an immediate jump. */
  private restartAutoplay(): void {
    this.startOrStopAutoplay();
  }

  protected pauseAutoplay(): void {
    this.interactionPaused.set(true);
    this.stopAutoplay();
  }

  protected resumeAutoplay(): void {
    this.interactionPaused.set(false);
    this.startOrStopAutoplay();
  }

  protected toggleAutoplay(): void {
    if (this.reducedMotion()) return;
    // Explicit user choice takes precedence over the hover/focus pause that led to this click.
    this.interactionPaused.set(false);
    this.autoplayPaused.update((paused) => !paused);
    this.startOrStopAutoplay();
  }

  private readonly onMotionPreferenceChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion.set(event.matches);
    if (event.matches) this.stopAutoplay();
    else this.startOrStopAutoplay();
  };

  // ---- 2. Impact ------------------------------------------------------------------------

  /** Empty array ⇒ section hidden. That is the intended behaviour, not a bug. */
  protected readonly hasMetrics = computed(() => this.metrics().length > 0);

  // ---- 3. Programmes --------------------------------------------------------------------

  /**
   * Programmes to show: featured ones first, then fill from the rest, capped at three. An editor
   * who has not ticked "featured" on anything still gets a populated section.
   */
  /**
   * Every programme, featured first.
   *
   * This used to end in `.slice(0, 3)`, which meant a fourth programme existed in the
   * database, was editable in the admin panel, and never appeared on the homepage — the
   * section silently cap'd at three with nothing in the UI to say so. A responsive grid keeps every published programme visible without a horizontal scroller.
   */
  protected readonly programCards = computed(() => {
    const all = this.programs();
    const featured = all.filter((program) => program.featured);
    const rest = all.filter((program) => !program.featured);
    return [...featured, ...rest];
  });

  protected programImage(program: Program): string {
    // Hashed from the slug rather than taken from list position, so a programme keeps its
    // photograph when another is added above it — and so the homepage strip and the
    // programmes index choose the same one.
    return program.coverImageUrl || fallbackPhoto(program.slug).url;
  }

  // ---- 4. Projects ----------------------------------------------------------------------

  protected readonly projectCards = computed(() => {
    const all = this.projects();
    const featured = all.filter((project) => project.featured);
    const rest = all.filter((project) => !project.featured);
    return [...featured, ...rest].slice(0, 3);
  });

  protected projectImage(index: number, project: Project): string {
    // Offset past the programme photographs so a project card never repeats the one above it.
    return project.coverImageUrl || fallbackPhoto(project.slug).url;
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

  /**
   * Optional About introduction, supplied by the homepage CMS.
   *
   * No default mission statement or history is composed here: without owner-approved title and
   * body copy the section is omitted rather than presenting sample seed text as organizational fact.
   */
  protected readonly story = computed(() => {
    const section = this.section('impact-story') ?? this.section('story');
    if (!section?.title?.trim() || !section.body?.trim()) return null;

    return {
      eyebrow: section.subtitle || 'About us',
      title: section.title,
      body: section.body,
      ctaLabel: section.ctaLabel || 'About us',
      ctaUrl: section.ctaUrl || '/about',
      imageUrl: section.imageUrl || PHOTO.community,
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

  /**
   * The three most recent articles.
   *
   * The API already returns newest first. Sliced here rather than in the request so the
   * homepage makes one call for the whole site's cache, and so a fourth article does not
   * silently push a section onto a phone screen.
   */
  protected readonly newsCards = computed(() =>
    this.news()
      .slice(0, 3)
      .map((article) => ({
        ...article,
        ...withPhoto(article, article.title),
      })),
  );

  constructor() {
    this.motionQuery?.addEventListener('change', this.onMotionPreferenceChange);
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
      news: this.content.news().pipe(catchError(() => of([] as NewsArticle[]))),
    }).subscribe(({ sections, programs, projects, campaigns, metrics, reports, news }) => {
      this.sections.set(sections);
      this.programs.set(programs);
      this.projects.set(projects);
      this.campaigns.set(campaigns);
      this.metrics.set(metrics);
      this.reports.set(reports);
      this.news.set(news);
      this.loading.set(false);
      // Sections arrive asynchronously, so autoplay cannot start in the constructor: there
      // is one slide (the fallback) and nothing to rotate to.
      this.startOrStopAutoplay();
    });

  }

  ngOnDestroy(): void {
    this.stopAutoplay();
    this.motionQuery?.removeEventListener('change', this.onMotionPreferenceChange);
  }
}
