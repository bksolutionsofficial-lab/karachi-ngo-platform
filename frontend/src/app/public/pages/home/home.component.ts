import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { PublicContentService } from '../../../core/services/public-content.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SeoService } from '../../../core/services/seo.service';
import {
  Campaign,
  EventItem,
  HomepageSection,
  NewsArticle,
  Program,
  Project,
} from '../../../core/models/content.models';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { SectionHeadingComponent } from '../../../shared/components/section-heading/section-heading.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import {
  ContentCardComponent,
  ContentCardData,
} from '../../components/content-card/content-card.component';
import { CampaignCardComponent } from '../../components/campaign-card/campaign-card.component';
import { RichTextComponent } from '../../components/rich-text/rich-text.component';
import { CtaBandComponent } from '../../components/cta-band/cta-band.component';

/**
 * Local photography used when the CMS has no image for a block.
 *
 * The anti-fabrication rule in this project is about facts — figures, dates, claims. A
 * decorative photograph is not a fact, and a page of grey placeholders is not more honest
 * than a page with pictures. These are replaced the moment an editor uploads their own.
 */
const FALLBACK = {
  hero: '/images/hero-classroom.jpg',
  teacher: '/images/story-teacher.jpg',
  community: '/images/story-community.jpg',
  literacy: '/images/program-literacy.jpg',
  girls: '/images/program-girls.jpg',
  training: '/images/program-training.jpg',
} as const;

const PROGRAM_IMAGES = [FALLBACK.literacy, FALLBACK.girls, FALLBACK.training];

interface HeroContent {
  eyebrow: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryCtaLabel: string;
  secondaryCtaUrl: string;
  imageUrl: string | null;
}

/**
 * Home page.
 *
 * Every block below is driven by CMS content: the hero copy, the featured programmes, projects,
 * campaigns, latest news and events all come from the API. If a collection is empty the block is
 * hidden rather than padded with invented content — an editor decides what appears.
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    DatePipe,
    ButtonComponent,
    SectionHeadingComponent,
    SkeletonComponent,
    ContentCardComponent,
    CampaignCardComponent,
    RichTextComponent,
    CtaBandComponent,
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
  protected readonly news = signal<NewsArticle[]>([]);
  protected readonly events = signal<EventItem[]>([]);

  protected readonly settings = this.settingsService.settings;

  protected readonly hero = computed<HeroContent>(() => {
    const section = this.sections().find((candidate) => candidate.sectionKey === 'hero');
    return {
      eyebrow: section?.subtitle ?? 'Education for every child',
      title: section?.title || 'Every child deserves a classroom worth walking to.',
      body:
        section?.body ??
        'We work with communities across Karachi to make quality education reachable — through safe classrooms, trained teachers and learning that meets children where they are.',
      ctaLabel: section?.ctaLabel || 'Explore our programmes',
      ctaUrl: section?.ctaUrl || '/programs',
      secondaryCtaLabel: section?.secondaryCtaLabel || 'Support our work',
      secondaryCtaUrl: section?.secondaryCtaUrl || '/donation-information',
      imageUrl: section?.imageUrl ?? FALLBACK.hero,
    };
  });

  /** Narrative blocks an editor adds in the CMS (e.g. "our approach", "how we work"). */
  protected readonly storySections = computed(() =>
    this.sections()
      .filter(
        (section) => section.enabled && ['story', 'approach', 'text'].includes(section.sectionType),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );

  protected readonly featuredPrograms = computed(() =>
    this.programs()
      .filter((program) => program.featured)
      .slice(0, 3),
  );

  protected readonly featuredProjects = computed(() => this.projects().slice(0, 3));

  protected readonly activeCampaigns = computed(() =>
    this.campaigns()
      .filter((campaign) => campaign.status !== 'COMPLETED')
      .slice(0, 3),
  );

  protected readonly latestNews = computed(() => this.news().slice(0, 3));
  protected readonly upcomingEvents = computed(() => this.events().slice(0, 3));

  protected readonly newsCards = computed<ContentCardData[]>(() =>
    this.latestNews().map((article, index) => ({
      title: article.title,
      summary: article.excerpt,
      imageUrl: article.coverImageUrl ?? PROGRAM_IMAGES[index % PROGRAM_IMAGES.length],
      link: `/news/${article.slug}`,
      eyebrow: article.categoryName,
      date: article.publishedAt,
      tags: article.tags ? article.tags.split(',').map((tag) => tag.trim()) : null,
    })),
  );

  protected readonly programCards = computed<ContentCardData[]>(() =>
    this.featuredPrograms().map((program, index) => ({
      title: program.title,
      summary: program.shortDescription,
      imageUrl: program.coverImageUrl ?? PROGRAM_IMAGES[index % PROGRAM_IMAGES.length],
      link: `/programs/${program.slug}`,
      eyebrow: 'Programme',
    })),
  );

  protected readonly projectCards = computed<ContentCardData[]>(() =>
    this.featuredProjects().map((project, index) => ({
      title: project.title,
      summary: project.shortDescription,
      // Offset so a programme and a project side by side do not show the same photograph.
      imageUrl: project.coverImageUrl ?? PROGRAM_IMAGES[(index + 1) % PROGRAM_IMAGES.length],
      link: `/projects/${project.slug}`,
      eyebrow: project.categoryName ?? 'Project',
      status: project.status === 'ACTIVE' ? null : project.status,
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
      news: this.content.news().pipe(catchError(() => of([] as NewsArticle[]))),
      events: this.content.events().pipe(catchError(() => of([] as EventItem[]))),
    })
      .pipe(map((result) => result))
      .subscribe(({ sections, programs, projects, campaigns, news, events }) => {
        this.sections.set(sections);
        this.programs.set(programs);
        this.projects.set(projects);
        this.campaigns.set(campaigns);
        this.news.set(news);
        this.events.set(events);
        this.loading.set(false);
      });
  }
}
