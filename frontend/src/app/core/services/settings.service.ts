import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';
import { SettingItem, SettingsMap } from '../models/admin.models';

export interface PublicSettings {
  siteName: string;
  shortName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  contactEmail: string;
  contactPhone: string;
  addressLines: string[];
  city: string;
  country: string;
  officeHours: string;
  social: { label: string; url: string; icon: string }[];
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  footerAbout: string;
  footerCopyright: string;
  announcement: string;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  donationInstructions: string;
  analyticsId: string;
}

/**
 * Fallback used until `/public/settings` answers, and if it never does.
 *
 * <p>It deliberately carries no organisation name: a placeholder that looks like a real
 * organisation would be rendered into the header, the page title and the Open Graph tags on a
 * deployment whose settings never loaded. An empty name lets each consumer fall back to its own
 * neutral wording instead.
 */
const EMPTY: PublicSettings = {
  siteName: '',
  shortName: '',
  tagline: '',
  description: '',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#0f5c4e',
  secondaryColor: '#c9922a',
  accentColor: '#123b36',
  contactEmail: '',
  contactPhone: '',
  addressLines: [],
  city: '',
  country: '',
  officeHours: '',
  social: [],
  seoTitle: '',
  seoDescription: '',
  ogImageUrl: '',
  footerAbout: '',
  footerCopyright: '',
  announcement: '',
  bankName: '',
  accountTitle: '',
  accountNumber: '',
  donationInstructions: '',
  analyticsId: '',
};

/**
 * Loads the public settings once per session and exposes them as signals. The public site and
 * admin shell both read branding from here so a settings change is reflected everywhere.
 */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly api = inject(ApiService);
  private readonly settingsSignal = signal<PublicSettings>(EMPTY);
  private readonly loadedSignal = signal(false);

  readonly settings = this.settingsSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();
  /** Falls back to a neutral label, never to a named organisation. */
  readonly siteName = computed(() => this.settingsSignal().siteName || environment.siteName);

  loadPublic(): Observable<SettingsMap> {
    return this.api.get<SettingsMap>('/public/settings').pipe(
      tap((map) => {
        this.settingsSignal.set(this.mapToPublic(map));
        this.loadedSignal.set(true);
      }),
    );
  }

  /** Admin: full setting catalogue with metadata. */
  all(): Observable<SettingItem[]> {
    return this.api.get<SettingItem[]>('/admin/settings');
  }

  update(values: SettingsMap): Observable<SettingItem[]> {
    return this.api
      .put<SettingItem[]>('/admin/settings', { values })
      .pipe(tap(() => this.loadPublic().subscribe({ error: () => undefined })));
  }

  updateSecurity(values: SettingsMap): Observable<{ message: string }> {
    return this.api.put<{ message: string }>('/admin/settings/security', { values });
  }

  private mapToPublic(map: SettingsMap): PublicSettings {
    const social: PublicSettings['social'] = [];
    const candidates: [string, string, string][] = [
      ['social.facebook', 'Facebook', 'facebook'],
      ['social.instagram', 'Instagram', 'instagram'],
      ['social.linkedin', 'LinkedIn', 'linkedin'],
      ['social.youtube', 'YouTube', 'youtube'],
      ['social.x', 'X', 'x'],
    ];
    for (const [key, label, icon] of candidates) {
      const url = map[key];
      if (url) {
        social.push({ label, url, icon });
      }
    }
    const addressLines = [map['contact.address_line1'], map['contact.address_line2']].filter(
      (line): line is string => !!line,
    );
    return {
      siteName: map['site.name'] || EMPTY.siteName,
      shortName: map['site.short_name'] ?? '',
      tagline: map['site.tagline'] ?? '',
      description: map['site.description'] ?? '',
      logoUrl: map['site.logo_url'] ?? '',
      faviconUrl: map['site.favicon_url'] ?? '',
      primaryColor: map['site.color_primary'] || EMPTY.primaryColor,
      secondaryColor: map['site.color_secondary'] || EMPTY.secondaryColor,
      accentColor: map['site.color_accent'] || EMPTY.accentColor,
      contactEmail: map['contact.email'] ?? '',
      contactPhone: map['contact.phone'] ?? '',
      addressLines,
      city: map['contact.city'] ?? '',
      country: map['contact.country'] ?? '',
      officeHours: map['contact.hours'] ?? '',
      social,
      seoTitle: map['seo.default_title'] ?? '',
      seoDescription: map['seo.default_description'] ?? '',
      ogImageUrl: map['seo.og_image_url'] ?? '',
      footerAbout: map['footer.about'] ?? '',
      footerCopyright: map['footer.copyright'] ?? '',
      announcement: map['site.announcement'] ?? '',
      bankName: map['donation.bank_name'] ?? '',
      accountTitle: map['donation.account_title'] ?? '',
      accountNumber: map['donation.account_number'] ?? '',
      donationInstructions: map['donation.instructions'] ?? '',
      analyticsId: map['seo.google_analytics_id'] ?? '',
    };
  }
}
