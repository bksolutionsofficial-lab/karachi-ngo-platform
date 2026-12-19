import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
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
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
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
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    ButtonComponent,
    SkeletonComponent,
    IconComponent,
    EmptyStateComponent,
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

    if (heroes.length === 0) {
      return [
        {
          id: 0,
          eyebrow: 'Education, built with Karachi',
          title: 'Every child deserves a classroom worth walking to.',
          body:
            'We work alongside communities across Karachi so that quality education is reachable — ' +
            'safe classrooms, trained teachers, and learning that starts where each child actually is.',
          primaryLabel: 'Explore our programmes',
          primaryUrl: '/programs',
          secondaryLabel: 'Volunteer with us',
          secondaryUrl: '/volunteer',
          imageUrl: PHOTO.hero,
          imageAlt: 'A classroom of students working together at their desks',
        },
      ];
    }

    return heroes.map((section, index) => ({
      id: section.id,
      eyebrow: section.subtitle || 'Education, built with Karachi',
      title: section.title || 'Every child deserves a classroom worth walking to.',
      body: section.body || '',
      primaryLabel: section.ctaLabel || 'Explore our programmes',
      primaryUrl: section.ctaUrl || '/programs',
      secondaryLabel: section.secondaryCtaLabel || 'Volunteer with us',
      secondaryUrl: section.secondaryCtaUrl || '/volunteer',
      imageUrl: section.imageUrl || HERO_PHOTO_SET[index % HERO_PHOTO_SET.length],
      // A CMS photograph is described by its title, which the editor controls; the bundled
      // fallback is described here, because it is a picture of children and "classroom" is
      // not an adequate description of it.
      imageAlt: section.imageUrl
        ? section.title || 'Our classroom'
        : PHOTO_ALT[HERO_PHOTO_SET[index % HERO_PHOTO_SET.length]],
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
   * section silently cap'd at three with nothing in the UI to say so. A row of cards that
   * scrolls sideways shows all of them without making a phone scroll through seven.
   */
  protected readonly programCards = computed(() => {
    const all = this.programs();
    const featured = all.filter((program) => program.featured);
    const rest = all.filter((program) => !program.featured);
    return [...featured, ...rest];
  });

  // ---- programmes carousel ---------------------------------------------------------------

  /** How many cards fit at once. Read from the scroll container rather than assumed. */
  protected readonly programPages = computed(() => {
    const total = this.programCards().length;
    const perView = this.programsPerView();
    return Math.max(1, Math.ceil(total / perView));
  });

  protected readonly programsPerView = signal(3);
  protected readonly programPage = signal(0);

  /** The scroll track, so the measurement and resize handling have something to measure. */
  private readonly programsTrack = viewChild<ElementRef<HTMLElement>>('track');

  /** Page indices for the dots. A computed, so the template does not build an array per check. */
  protected readonly programPageIndexes = computed(() =>
    Array.from({ length: this.programPages() }, (_, index) => index),
  );

  /**
   * Measure the card width and the container width, so "a page" is however many cards the
   * current viewport actually shows. Hard-coding 3 breaks at 320px, where one card is wider
   * than the screen.
   *
   * Bound to the track after render and on resize. Reading layout in the template would be
   * one forced reflow per change-detection pass; this runs once per size change.
   */
  protected measurePrograms(track: HTMLElement): void {
    const card = track.querySelector<HTMLElement>('.program-card');
    if (!card) return;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || '0') || 0;
    const perView = Math.max(1, Math.round((track.clientWidth + gap) / (card.offsetWidth + gap)));
    this.programsPerView.set(perView);
    this.programPage.set(0);
  }

  protected scrollPrograms(track: HTMLElement, direction: 1 | -1): void {
    const card = track.querySelector<HTMLElement>('.program-card');
    if (!card) return;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || '0') || 0;
    const step = (card.offsetWidth + gap) * direction;

    const maxScroll = track.scrollWidth - track.clientWidth;
    const target = Math.max(0, Math.min(maxScroll, track.scrollLeft + step));
    track.scrollTo({ left: target, behavior: this.motionQuery?.matches ? 'auto' : 'smooth' });
  }

  /** Keep the dots in step with momentum scrolling, not only with the buttons. */
  protected onProgramsScroll(track: HTMLElement): void {
    const card = track.querySelector<HTMLElement>('.program-card');
    if (!card) return;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || '0') || 0;
    const step = (card.offsetWidth + gap) * this.programsPerView();
    this.programPage.set(step > 0 ? Math.round(track.scrollLeft / step) : 0);
  }

  /** Re-measure when the viewport crosses a breakpoint, so the dots match the cards. */
  private readonly onResize = (): void => {
    const track = this.programsTrack()?.nativeElement;
    if (track) this.measurePrograms(track);
  };

  protected goToProgramPage(track: HTMLElement, page: number): void {
    const card = track.querySelector<HTMLElement>('.program-card');
    if (!card) return;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || '0') || 0;
    const step = (card.offsetWidth + gap) * this.programsPerView();
    track.scrollTo({ left: page * step, behavior: this.motionQuery?.matches ? 'auto' : 'smooth' });
  }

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
    return [...featured, ...rest].slice(0, 2);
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

  protected readonly hasEvidence = computed(
    () => this.reportItems().length > 0 || this.quotes().length > 0,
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
      // The programmes strip is created by the same change detection that just ran, so the
      // ViewChild is not populated until the next tick.
      queueMicrotask(() => this.onResize());
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onResize, { passive: true });
    }
  }

  ngOnDestroy(): void {
    this.stopAutoplay();
    this.motionQuery?.removeEventListener('change', this.onMotionPreferenceChange);
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
  }
}
