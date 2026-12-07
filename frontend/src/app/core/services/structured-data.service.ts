import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { SettingsService } from './settings.service';

/**
 * JSON-LD structured data.
 *
 * <p>Search engines read this to render an organisation card, breadcrumb trails and article details
 * — the difference between a plain blue link and a result with a logo and a date. It is generated
 * from the same settings the page displays, so it can never describe an organisation the visitor
 * does not see.
 *
 * <p>A single `<script type="application/ld+json" id="app-ld-json">` element is kept in the head and
 * rewritten on navigation, rather than appending a new block per page, which would leave the
 * previous page's organisation data behind and confuse a crawler.
 */
@Injectable({ providedIn: 'root' })
export class StructuredDataService {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(SettingsService);

  private static readonly SCRIPT_ID = 'app-ld-json';

  /** Organisation node. Call once per page load from the public shell. */
  organisation(): void {
    const s = this.settings.settings();
    if (!s.siteName) {
      // Nothing to describe yet: emitting an Organization with an empty name is worse than silence.
      return;
    }
    const sameAs = s.social.map((entry) => entry.url).filter(Boolean);
    this.write({
      '@context': 'https://schema.org',
      '@type': 'NGO',
      name: s.siteName,
      alternateName: s.shortName || undefined,
      description: s.description || s.seoDescription || undefined,
      url: this.origin(),
      logo: s.logoUrl || undefined,
      email: s.contactEmail || undefined,
      telephone: s.contactPhone || undefined,
      address: s.addressLines.length
        ? {
            '@type': 'PostalAddress',
            streetAddress: s.addressLines.join(', '),
            addressLocality: s.city || undefined,
            addressCountry: s.country || undefined,
          }
        : undefined,
      sameAs: sameAs.length ? sameAs : undefined,
    });
  }

  /** Article node for a news article or story. */
  article(input: {
    title: string;
    description?: string | null;
    image?: string | null;
    path: string;
    publishedAt?: string | null;
    updatedAt?: string | null;
    author?: string | null;
  }): void {
    this.write({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: input.title,
      description: input.description ?? undefined,
      image: input.image ?? undefined,
      datePublished: input.publishedAt ?? undefined,
      dateModified: input.updatedAt ?? input.publishedAt ?? undefined,
      author: input.author ? { '@type': 'Person', name: input.author } : undefined,
      publisher: { '@type': 'Organization', name: this.settings.settings().siteName },
      mainEntityOfPage: `${this.origin()}${input.path}`,
    });
  }

  /** Breadcrumb trail; `items` must be ordered from the site root outward. */
  breadcrumbs(items: { name: string; path: string }[]): void {
    if (items.length === 0) {
      return;
    }
    this.write({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: `${this.origin()}${item.path}`,
      })),
    });
  }

  /** Removes the block — used when navigating to a page that should not carry the previous node. */
  clear(): void {
    this.document.getElementById(StructuredDataService.SCRIPT_ID)?.remove();
  }

  private write(payload: Record<string, unknown>): void {
    let script = this.document.getElementById(StructuredDataService.SCRIPT_ID);
    if (!script) {
      script = this.document.createElement('script');
      script.id = StructuredDataService.SCRIPT_ID;
      script.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(script);
    }
    // Strip undefined members: JSON.stringify would keep the keys out anyway, but building the
    // object without them keeps the emitted block readable in view-source.
    const cleaned = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => value !== undefined && value !== null),
    );
    script.textContent = JSON.stringify(cleaned);
  }

  private origin(): string {
    return this.document.location?.origin ?? '';
  }
}
