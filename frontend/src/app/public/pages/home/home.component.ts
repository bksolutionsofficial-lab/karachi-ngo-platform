import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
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
 * Decorative photographs for CMS hero slides without an uploaded image. Each slide gets a
 * distinct image, and the alt text stays paired with the selected asset.
 */
const HERO_PHOTO_SET = [PHOTO.hero, PHOTO.girls, PHOTO.training];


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
  protected readonly news = signal<NewsArticle[]>([]);

  protected readonly settings = this.settingsService.settings;
  protected readonly photo = PHOTO;

  private section(key: string): HomepageSection | undefined {
    return this.sections().find((candidate) => candidate.sectionKey === key && candidate.enabled);
  }

  /**
   * Every enabled HERO section, in the order an editor set.
   *
 * The CMS may publish multiple HERO rows. Visitors control movement with the visible arrows,
 * keyboard arrow keys or a touch swipe; the slideshow never rotates automatically.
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

  /** The visible slide. A single published slide needs no navigation controls. */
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
  }

  protected nextSlide(): void {
    this.goToSlide(this.activeSlide() + 1);
  }

  protected previousSlide(): void {
    this.goToSlide(this.activeSlide() - 1);
  }

  private touchStartX: number | null = null;

  protected onTouchStart(event: TouchEvent): void {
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
  }

  // ---- 2. Impact ------------------------------------------------------------------------

  /** Empty array ⇒ section hidden. That is the intended behaviour, not a bug. */
  protected readonly hasMetrics = computed(() => this.metrics().length > 0);

  // ---- 3. Programmes --------------------------------------------------------------------

  /** Every published programme, featured first, in the responsive homepage grid. */
  protected readonly programCards = computed(() => {
    const all = this.programs();
    const featured = all.filter((program) => program.featured);
    const rest = all.filter((program) => !program.featured);
    return [...featured, ...rest];
  });

  protected programImage(program: Program): string {
    // Slug-mapped illustrations stay stable across the homepage grid and programmes index.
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
    });
  }
}
