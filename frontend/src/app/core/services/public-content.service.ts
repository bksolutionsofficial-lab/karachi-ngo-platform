import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  Campaign,
  CmsPage,
  EventItem,
  GalleryAlbum,
  HomepageSection,
  ImpactMetric,
  NavItem,
  NewsArticle,
  NewsCategory,
  Program,
  Project,
  ProjectCategory,
  PublicPage,
  ReportDocument,
  VolunteerApplication,
} from '../models/content.models';
import { ApiService } from './api.service';

/**
 * Read-only public content API. Responses are cached in-flight and for the lifetime of the page
 * load (the backend caches too), which keeps navigation instant without serving stale data
 * across reloads.
 */
@Injectable({ providedIn: 'root' })
export class PublicContentService {
  private readonly api = inject(ApiService);

  private cached = new Map<string, Observable<unknown>>();

  private cache<T>(key: string, factory: () => Observable<T>): Observable<T> {
    const existing = this.cached.get(key);
    if (existing) {
      return existing as Observable<T>;
    }
    const stream = factory().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    this.cached.set(key, stream);
    return stream;
  }

  homepage(): Observable<HomepageSection[]> {
    return this.cache('homepage', () => this.api.get<HomepageSection[]>('/public/cms/homepage'));
  }

  /**
   * Verified headline metrics. Empty until an editor publishes them with a source — the
   * homepage hides the section in that case rather than showing zeroes.
   */
  impactMetrics(): Observable<ImpactMetric[]> {
    return this.cache('impact-metrics', () => this.api.get<ImpactMetric[]>('/public/impact'));
  }

  navigation(location: 'HEADER' | 'FOOTER' | 'FOOTER_LEGAL'): Observable<NavItem[]> {
    return this.cache(`nav-${location}`, () =>
      this.api.get<NavItem[]>('/public/cms/navigation', { location }),
    );
  }

  page(slug: string): Observable<PublicPage> {
    return this.api.get<PublicPage>(`/public/cms/pages/${encodeURIComponent(slug)}`);
  }

  programs(): Observable<Program[]> {
    return this.cache('programs', () => this.api.get<Program[]>('/public/programs'));
  }

  program(slug: string): Observable<Program> {
    return this.api.get<Program>(`/public/programs/${encodeURIComponent(slug)}`);
  }

  projects(categoryId?: number): Observable<Project[]> {
    return this.cache(`projects-${categoryId ?? 'all'}`, () =>
      this.api.get<Project[]>('/public/projects', { categoryId }),
    );
  }

  project(slug: string): Observable<Project> {
    return this.api.get<Project>(`/public/projects/${encodeURIComponent(slug)}`);
  }

  projectCategories(): Observable<ProjectCategory[]> {
    return this.cache('project-categories', () =>
      this.api.get<ProjectCategory[]>('/public/projects/categories'),
    );
  }

  campaigns(): Observable<Campaign[]> {
    return this.cache('campaigns', () => this.api.get<Campaign[]>('/public/campaigns'));
  }

  campaign(slug: string): Observable<Campaign> {
    return this.api.get<Campaign>(`/public/campaigns/${encodeURIComponent(slug)}`);
  }

  news(categoryId?: number, tag?: string): Observable<NewsArticle[]> {
    return this.cache(`news-${categoryId ?? 'all'}-${tag ?? ''}`, () =>
      this.api.get<NewsArticle[]>('/public/news', { categoryId, tag }),
    );
  }

  article(slug: string): Observable<NewsArticle> {
    return this.api.get<NewsArticle>(`/public/news/${encodeURIComponent(slug)}`);
  }

  newsCategories(): Observable<NewsCategory[]> {
    return this.cache('news-categories', () =>
      this.api.get<NewsCategory[]>('/public/news/categories'),
    );
  }

  events(): Observable<EventItem[]> {
    return this.cache('events', () => this.api.get<EventItem[]>('/public/events'));
  }

  event(slug: string): Observable<EventItem> {
    return this.api.get<EventItem>(`/public/events/${encodeURIComponent(slug)}`);
  }

  gallery(): Observable<GalleryAlbum[]> {
    return this.cache('gallery', () => this.api.get<GalleryAlbum[]>('/public/gallery'));
  }

  album(slug: string): Observable<GalleryAlbum> {
    return this.api.get<GalleryAlbum>(`/public/gallery/${encodeURIComponent(slug)}`);
  }

  reports(type?: string): Observable<ReportDocument[]> {
    return this.cache(`reports-${type ?? 'all'}`, () =>
      this.api.get<ReportDocument[]>('/public/reports', { type }),
    );
  }

  reportDownloadUrl(id: number): string {
    return `${this.api.origin()}/api/v1/public/reports/${id}/download`;
  }

  submitContact(payload: Record<string, unknown>): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/public/inquiries', payload);
  }

  submitVolunteer(payload: Record<string, unknown>): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/public/volunteer-applications', payload);
  }

  /** Called after an admin edits content so the next visit re-fetches. */
  invalidate(): void {
    this.cached.clear();
  }
}
