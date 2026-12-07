import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';

export interface SeoConfig {
  title: string;
  description?: string;
  image?: string | null;
  /** Path relative to the site root; used for the canonical and og:url tags. */
  path?: string;
  noIndex?: boolean;
  type?: 'website' | 'article';
  publishedAt?: string | null;
  siteName?: string;
}

/**
 * Centralised metadata. Every routed page calls `apply` so titles, descriptions, Open Graph tags
 * and canonical URLs stay correct as the SPA navigates — SPA route changes otherwise leave stale
 * metadata from the previous page.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  apply(config: SeoConfig): void {
    const siteName = config.siteName ?? environment.siteName;
    const fullTitle = config.title.includes(siteName)
      ? config.title
      : `${config.title} · ${siteName}`;
    this.title.setTitle(fullTitle);
    const description = config.description ?? environment.defaultDescription;

    this.setTag('name', 'description', description);
    this.setTag('property', 'og:title', fullTitle);
    this.setTag('property', 'og:description', description);
    this.setTag('property', 'og:type', config.type ?? 'website');
    this.setTag('property', 'og:site_name', siteName);
    this.setTag('name', 'twitter:title', fullTitle);
    this.setTag('name', 'twitter:description', description);

    if (config.image) {
      this.setTag('property', 'og:image', config.image);
      this.setTag('name', 'twitter:image', config.image);
    }

    if (config.publishedAt) {
      this.setTag('property', 'article:published_time', config.publishedAt);
    }

    this.setRobots(config.noIndex ?? false);

    if (config.path) {
      const origin = this.siteOrigin();
      const canonical = `${origin}${config.path}`;
      this.setLink('canonical', canonical);
      this.setTag('property', 'og:url', canonical);
    }
  }

  private setTag(attribute: 'name' | 'property', key: string, value: string): void {
    this.meta.updateTag({ [attribute]: key, content: value });
  }

  private setRobots(noIndex: boolean): void {
    this.meta.updateTag({
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
    });
  }

  private setLink(rel: string, href: string): void {
    const head = this.document.head;
    let element = head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!element) {
      element = this.document.createElement('link');
      element.setAttribute('rel', rel);
      head.appendChild(element);
    }
    element.setAttribute('href', href);
  }

  /**
   * Absolute origin for canonical URLs.
   *
   * <p>Configured `siteUrl` wins when present, because the origin a page is served from is not
   * always the origin it should be indexed under (a preview deployment, a staging host, a www
   * alias). Falling back to the live origin keeps local development honest.
   */
  private siteOrigin(): string {
    if (environment.siteUrl) {
      return environment.siteUrl.replace(/\/$/, '');
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return '';
  }
}
