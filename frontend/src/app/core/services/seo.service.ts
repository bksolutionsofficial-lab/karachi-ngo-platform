import { DOCUMENT } from '@angular/common';
import { Injectable, Injector, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { SettingsService } from './settings.service';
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

  private readonly settings = inject(SettingsService);
  private readonly injector = inject(Injector);
  private appliedNavigation?: number;

  appliedForCurrentNavigation(): boolean {
    const id = this.injector.get(Router).currentNavigation()?.id;
    return id !== undefined && this.appliedNavigation === id;
  }

  apply(config: SeoConfig): void {
    this.appliedNavigation = this.injector.get(Router).currentNavigation()?.id;
    const siteName = config.siteName || this.settings.siteName();
    const shortName = this.settings.settings().shortName || siteName.split(/\s+/).map(word => word[0]).join("").toUpperCase();
    const branded = config.title.includes(siteName) || (shortName && config.title.split(/\s*[|·–]\s*/).includes(shortName));
    const fullTitle = branded ? config.title : `${config.title} · ${siteName}`;
    this.title.setTitle(fullTitle);
    const description = config.description || this.settings.settings().seoDescription || environment.defaultDescription;

    this.setTag('name', 'description', description);
    this.setTag('property', 'og:title', fullTitle);
    this.setTag('property', 'og:description', description);
    this.setTag('property', 'og:type', config.type ?? 'website');
    this.setTag('property', 'og:site_name', siteName);
    this.setTag('name', 'twitter:title', fullTitle);
    this.setTag('name', 'twitter:description', description);

    const image = this.absoluteImage(config.image || this.settings.settings().ogImageUrl || this.settings.settings().logoUrl);
    this.optionalTag('property', 'og:image', image);
    this.optionalTag('name', 'twitter:image', image);
    this.optionalTag('property', 'article:published_time', config.type === 'article' ? config.publishedAt : null);
    this.setRobots(config.noIndex ?? false);
    const path = (config.path || this.document.location.pathname).split(/[?#]/)[0];
    if (config.noIndex) {
      this.document.head.querySelector('link[rel="canonical"]')?.remove();
      this.optionalTag('property', 'og:url', null);
    } else {
      const canonical = this.siteOrigin() + '/' + path.replace(/^\/+/, '');
      this.setLink('canonical', canonical);
      this.setTag('property', 'og:url', canonical);
    }
  }

  private absoluteImage(value?: string | null): string | null {
    try {
      if (!value) return null;
      const url = new URL(value, this.siteOrigin());
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }

  private optionalTag(attribute: 'name' | 'property', key: string, value?: string | null): void {
    if (value) this.setTag(attribute, key, value);
    else this.meta.removeTag(`${attribute}="${key}"`);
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
