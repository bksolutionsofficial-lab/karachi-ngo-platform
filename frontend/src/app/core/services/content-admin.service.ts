import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Campaign,
  CmsPage,
  PageRevision,
  Donation,
  Donor,
  EventItem,
  FinancialSummary,
  GalleryAlbum,
  HomepageSection,
  Inquiry,
  NavItem,
  NewsArticle,
  NewsCategory,
  NotificationItem,
  Program,
  Project,
  ProjectCategory,
  ReportDocument,
  Volunteer,
  VolunteerApplication,
} from '../models/content.models';
import { MediaItem, PageResponse } from '../models/api.models';
import { ApiService } from './api.service';

export interface ListQuery {
  q?: string;
  status?: string;
  categoryId?: number;
  page?: number;
  size?: number;
  sort?: string;
}

/** CMS pages, homepage sections and navigation. */
@Injectable({ providedIn: 'root' })
export class CmsAdminService {
  private readonly api = inject(ApiService);

  pages(query: ListQuery): Observable<PageResponse<CmsPage>> {
    return this.api.get<PageResponse<CmsPage>>('/admin/cms/pages', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
    });
  }

  page(id: number): Observable<CmsPage> {
    return this.api.get<CmsPage>(`/admin/cms/pages/${id}`);
  }

  revisions(id: number): Observable<PageRevision[]> {
    return this.api.get<PageRevision[]>(`/admin/cms/pages/${id}/revisions`);
  }

  createPage(payload: Partial<CmsPage>): Observable<CmsPage> {
    return this.api.post<CmsPage>('/admin/cms/pages', payload);
  }

  updatePage(id: number, payload: Partial<CmsPage>): Observable<CmsPage> {
    return this.api.put<CmsPage>(`/admin/cms/pages/${id}`, payload);
  }

  publishPage(id: number): Observable<CmsPage> {
    return this.api.post<CmsPage>(`/admin/cms/pages/${id}/publish`);
  }

  unpublishPage(id: number): Observable<CmsPage> {
    return this.api.post<CmsPage>(`/admin/cms/pages/${id}/unpublish`);
  }

  deletePage(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/cms/pages/${id}`);
  }

  homepage(): Observable<HomepageSection[]> {
    return this.api.get<HomepageSection[]>('/admin/cms/homepage');
  }

  updateSection(id: number, payload: Partial<HomepageSection>): Observable<HomepageSection> {
    return this.api.put<HomepageSection>(`/admin/cms/homepage/${id}`, payload);
  }

  /** Add a hero slide. Only HERO is accepted; the server rejects the other types. */
  createSection(payload: Partial<HomepageSection>): Observable<HomepageSection> {
    return this.api.post<HomepageSection>('/admin/cms/homepage', payload);
  }

  /** Remove a hero slide. The server refuses to delete the last one. */
  deleteSection(id: number): Observable<void> {
    return this.api.delete<void>(`/admin/cms/homepage/${id}`);
  }

  navigation(location: string): Observable<NavItem[]> {
    return this.api.get<NavItem[]>('/admin/cms/navigation', { location });
  }

  createNavigation(payload: Partial<NavItem>): Observable<NavItem> {
    return this.api.post<NavItem>('/admin/cms/navigation', payload);
  }

  updateNavigation(id: number, payload: Partial<NavItem>): Observable<NavItem> {
    return this.api.put<NavItem>(`/admin/cms/navigation/${id}`, payload);
  }

  deleteNavigation(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/cms/navigation/${id}`);
  }
}

/** Media library. */
@Injectable({ providedIn: 'root' })
export class MediaAdminService {
  private readonly api = inject(ApiService);

  list(query: {
    q?: string;
    category?: string;
    page?: number;
    size?: number;
  }): Observable<PageResponse<MediaItem>> {
    return this.api.get<PageResponse<MediaItem>>('/admin/media', {
      q: query.q,
      category: query.category,
      page: query.page ?? 0,
      size: query.size ?? 24,
    });
  }

  upload(file: File, fields: { category?: string; altText?: string }): Observable<MediaItem> {
    const clean: Record<string, string> = {};
    if (fields.category) {
      clean['category'] = fields.category;
    }
    if (fields.altText) {
      clean['altText'] = fields.altText;
    }
    return this.api.upload<MediaItem>('/admin/media', file, clean);
  }

  update(
    id: number,
    payload: { altText?: string; caption?: string; category?: string; visibility?: string },
  ): Observable<MediaItem> {
    return this.api.put<MediaItem>(`/admin/media/${id}`, payload);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/media/${id}`);
  }
}

/** Programs, projects and campaigns. */
@Injectable({ providedIn: 'root' })
export class ProgrammeAdminService {
  private readonly api = inject(ApiService);

  programs(query: ListQuery): Observable<PageResponse<Program>> {
    return this.api.get<PageResponse<Program>>('/admin/programs', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  program(id: number): Observable<Program> {
    return this.api.get<Program>(`/admin/programs/${id}`);
  }

  createProgram(payload: Partial<Program>): Observable<Program> {
    return this.api.post<Program>('/admin/programs', payload);
  }

  updateProgram(id: number, payload: Partial<Program>): Observable<Program> {
    return this.api.put<Program>(`/admin/programs/${id}`, payload);
  }

  publishProgram(id: number, publish: boolean): Observable<Program> {
    return this.api.post<Program>(`/admin/programs/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  deleteProgram(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/programs/${id}`);
  }

  projects(query: ListQuery): Observable<PageResponse<Project>> {
    return this.api.get<PageResponse<Project>>('/admin/projects', {
      q: query.q,
      status: query.status,
      category: query.categoryId,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  project(id: number): Observable<Project> {
    return this.api.get<Project>(`/admin/projects/${id}`);
  }

  createProject(payload: Partial<Project>): Observable<Project> {
    return this.api.post<Project>('/admin/projects', payload);
  }

  updateProject(id: number, payload: Partial<Project>): Observable<Project> {
    return this.api.put<Project>(`/admin/projects/${id}`, payload);
  }

  publishProject(id: number, publish: boolean): Observable<Project> {
    return this.api.post<Project>(`/admin/projects/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  deleteProject(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/projects/${id}`);
  }

  projectCategories(): Observable<ProjectCategory[]> {
    return this.api.get<ProjectCategory[]>('/admin/projects/categories');
  }

  createProjectCategory(name: string): Observable<ProjectCategory> {
    return this.api.post<ProjectCategory>('/admin/projects/categories?name=' + encodeURIComponent(name), {});
  }

  campaigns(query: ListQuery): Observable<PageResponse<Campaign>> {
    return this.api.get<PageResponse<Campaign>>('/admin/campaigns', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  campaign(id: number): Observable<Campaign> {
    return this.api.get<Campaign>(`/admin/campaigns/${id}`);
  }

  createCampaign(payload: Partial<Campaign>): Observable<Campaign> {
    return this.api.post<Campaign>('/admin/campaigns', payload);
  }

  updateCampaign(id: number, payload: Partial<Campaign>): Observable<Campaign> {
    return this.api.put<Campaign>(`/admin/campaigns/${id}`, payload);
  }

  publishCampaign(id: number, publish: boolean): Observable<Campaign> {
    return this.api.post<Campaign>(`/admin/campaigns/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  deleteCampaign(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/campaigns/${id}`);
  }
}

/** Donations and finance. */
@Injectable({ providedIn: 'root' })
export class DonationAdminService {
  private readonly api = inject(ApiService);

  list(query: {
    q?: string;
    status?: string;
    campaignId?: number;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<PageResponse<Donation>> {
    return this.api.get<PageResponse<Donation>>('/admin/donations', {
      q: query.q,
      status: query.status,
      campaignId: query.campaignId,
      from: query.from,
      to: query.to,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  get(id: number): Observable<Donation> {
    return this.api.get<Donation>(`/admin/donations/${id}`);
  }

  create(payload: Record<string, unknown>): Observable<Donation> {
    return this.api.post<Donation>('/admin/donations', payload);
  }

  update(id: number, payload: Record<string, unknown>): Observable<Donation> {
    return this.api.put<Donation>(`/admin/donations/${id}`, payload);
  }

  verify(id: number, note?: string): Observable<Donation> {
    return this.api.post<Donation>(`/admin/donations/${id}/verify`, { note });
  }

  reject(id: number, reason: string): Observable<Donation> {
    return this.api.post<Donation>(`/admin/donations/${id}/reject`, { reason });
  }

  refund(id: number, reason: string): Observable<Donation> {
    return this.api.post<Donation>(`/admin/donations/${id}/refund`, { reason });
  }

  issueReceipt(id: number): Observable<Donation> {
    return this.api.post<Donation>(`/admin/donations/${id}/receipt`);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/donations/${id}`);
  }

  summary(): Observable<FinancialSummary> {
    return this.api.get<FinancialSummary>('/admin/donations/summary');
  }

  exportCsv(query: { from?: string; to?: string; status?: string }): Observable<string> {
    return this.api.getText('/admin/donations/export', {
      from: query.from,
      to: query.to,
      status: query.status,
    });
  }
}

/** Volunteers, news, events, gallery, reports, inquiries and notifications. */
@Injectable({ providedIn: 'root' })
export class OperationsAdminService {
  private readonly api = inject(ApiService);

  // ---- volunteers ----
  applications(query: ListQuery): Observable<PageResponse<VolunteerApplication>> {
    return this.api.get<PageResponse<VolunteerApplication>>('/admin/volunteers/applications', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
    });
  }

  application(id: number): Observable<VolunteerApplication> {
    return this.api.get<VolunteerApplication>(`/admin/volunteers/applications/${id}`);
  }

  reviewApplication(
    id: number,
    decision: string,
    notes?: string,
  ): Observable<VolunteerApplication> {
    return this.api.post<VolunteerApplication>(`/admin/volunteers/applications/${id}/review`, {
      decision,
      notes,
    });
  }

  volunteers(query: ListQuery): Observable<PageResponse<Volunteer>> {
    return this.api.get<PageResponse<Volunteer>>('/admin/volunteers', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
    });
  }

  updateVolunteer(id: number, payload: Record<string, unknown>): Observable<Volunteer> {
    return this.api.put<Volunteer>(`/admin/volunteers/${id}`, payload);
  }

  deleteVolunteer(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/volunteers/${id}`);
  }

  exportVolunteers(): Observable<string> {
    return this.api.getText('/admin/volunteers/export');
  }

  // ---- news ----
  news(query: ListQuery): Observable<PageResponse<NewsArticle>> {
    return this.api.get<PageResponse<NewsArticle>>('/admin/news', {
      q: query.q,
      status: query.status,
      categoryId: query.categoryId,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  article(id: number): Observable<NewsArticle> {
    return this.api.get<NewsArticle>(`/admin/news/${id}`);
  }

  createArticle(payload: Partial<NewsArticle>): Observable<NewsArticle> {
    return this.api.post<NewsArticle>('/admin/news', payload);
  }

  updateArticle(id: number, payload: Partial<NewsArticle>): Observable<NewsArticle> {
    return this.api.put<NewsArticle>(`/admin/news/${id}`, payload);
  }

  publishArticle(id: number, publish: boolean): Observable<NewsArticle> {
    return this.api.post<NewsArticle>(`/admin/news/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  deleteArticle(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/news/${id}`);
  }

  newsCategories(): Observable<NewsCategory[]> {
    return this.api.get<NewsCategory[]>('/admin/news/categories');
  }

  createNewsCategory(name: string): Observable<NewsCategory> {
    return this.api.post<NewsCategory>(`/admin/news/categories?name=${encodeURIComponent(name)}`);
  }

  // ---- events ----
  events(query: ListQuery): Observable<PageResponse<EventItem>> {
    return this.api.get<PageResponse<EventItem>>('/admin/events', {
      q: query.q,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  event(id: number): Observable<EventItem> {
    return this.api.get<EventItem>(`/admin/events/${id}`);
  }

  createEvent(payload: Partial<EventItem>): Observable<EventItem> {
    return this.api.post<EventItem>('/admin/events', payload);
  }

  updateEvent(id: number, payload: Partial<EventItem>): Observable<EventItem> {
    return this.api.put<EventItem>(`/admin/events/${id}`, payload);
  }

  publishEvent(id: number, publish: boolean): Observable<EventItem> {
    return this.api.post<EventItem>(`/admin/events/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  deleteEvent(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/events/${id}`);
  }

  // ---- gallery ----
  albums(): Observable<GalleryAlbum[]> {
    return this.api.get<GalleryAlbum[]>('/admin/gallery');
  }

  album(id: number): Observable<GalleryAlbum> {
    return this.api.get<GalleryAlbum>(`/admin/gallery/${id}`);
  }

  createAlbum(payload: Partial<GalleryAlbum>): Observable<GalleryAlbum> {
    return this.api.post<GalleryAlbum>('/admin/gallery', payload);
  }

  updateAlbum(id: number, payload: Partial<GalleryAlbum>): Observable<GalleryAlbum> {
    return this.api.put<GalleryAlbum>(`/admin/gallery/${id}`, payload);
  }

  publishAlbum(id: number, publish: boolean): Observable<GalleryAlbum> {
    return this.api.post<GalleryAlbum>(`/admin/gallery/${id}/${publish ? 'publish' : 'unpublish'}`);
  }

  addAlbumImage(id: number, mediaId: number, caption?: string): Observable<GalleryAlbum> {
    return this.api.post<GalleryAlbum>(`/admin/gallery/${id}/images`, { mediaId, caption });
  }

  removeAlbumImage(id: number, imageId: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/gallery/${id}/images/${imageId}`);
  }

  deleteAlbum(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/gallery/${id}`);
  }

  // ---- reports ----
  reports(): Observable<ReportDocument[]> {
    return this.api.get<ReportDocument[]>('/admin/reports');
  }

  report(id: number): Observable<ReportDocument> {
    return this.api.get<ReportDocument>(`/admin/reports/${id}`);
  }

  createReport(payload: Partial<ReportDocument>): Observable<ReportDocument> {
    return this.api.post<ReportDocument>('/admin/reports', payload);
  }

  updateReport(id: number, payload: Partial<ReportDocument>): Observable<ReportDocument> {
    return this.api.put<ReportDocument>(`/admin/reports/${id}`, payload);
  }

  publishReport(id: number, publish: boolean): Observable<ReportDocument> {
    return this.api.post<ReportDocument>(
      `/admin/reports/${id}/${publish ? 'publish' : 'unpublish'}`,
    );
  }

  deleteReport(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/reports/${id}`);
  }

  // ---- inquiries ----
  inquiries(query: ListQuery & { type?: string }): Observable<PageResponse<Inquiry>> {
    return this.api.get<PageResponse<Inquiry>>('/admin/inquiries', {
      q: query.q,
      status: query.status,
      type: query.type,
      page: query.page ?? 0,
      size: query.size ?? 20,
    });
  }

  inquiry(id: number): Observable<Inquiry> {
    return this.api.get<Inquiry>(`/admin/inquiries/${id}`);
  }

  updateInquiry(
    id: number,
    payload: { status?: string; assignedTo?: number; internalNotes?: string },
  ): Observable<Inquiry> {
    return this.api.patch<Inquiry>(`/admin/inquiries/${id}`, payload);
  }

  // ---- notifications ----
  notifications(page = 0, size = 20): Observable<PageResponse<NotificationItem>> {
    return this.api.get<PageResponse<NotificationItem>>('/admin/notifications', { page, size });
  }

  recentNotifications(): Observable<{
    unread: number;
    items: NotificationItem[];
  }> {
    return this.api.get<{ unread: number; items: NotificationItem[] }>(
      '/admin/notifications/recent',
    );
  }

  markNotificationRead(id: number): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/notifications/${id}/read`);
  }

  markAllNotificationsRead(): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('/admin/notifications/read-all');
  }
}

/** Donor list helper (donors surface through donations; no separate CRUD is exposed). */
export type { Donor };
