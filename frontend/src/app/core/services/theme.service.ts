import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable } from '@angular/core';
import { SettingsService } from './settings.service';

/**
 * Applies the admin-configured brand colours and favicon to the document at runtime, so changing
 * a colour in the settings screen restyles the site without a rebuild.
 *
 * <p>Values are validated as hex colours before being written to CSS custom properties, and the
 * favicon URL must be http(s) — this prevents injecting arbitrary CSS or a `javascript:` URL into
 * a style or icon slot.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(SettingsService);
  private applied = false;

  constructor() {
    effect(() => {
      const s = this.settings.settings();
      if (!this.settings.loaded()) {
        return;
      }
      this.applyColours(s.primaryColor, s.secondaryColor, s.accentColor);
      this.applyFavicon(s.faviconUrl);
      this.applyDocumentTitle(s.siteName);
      this.applied = true;
    });
  }

  get hasApplied(): boolean {
    return this.applied;
  }

  private applyColours(primary: string, secondary: string, accent: string): void {
    const root = this.document.documentElement;
    if (isHex(primary)) {
      root.style.setProperty('--color-primary', primary);
      root.style.setProperty('--brand-primary', primary);
      root.style.setProperty('--brand-primary-strong', shade(primary, -0.18));
      root.style.setProperty('--brand-primary-soft', tint(primary, 0.9));
      root.style.setProperty('--brand-primary-border', tint(primary, 0.72));
      root.style.setProperty('--brand-accent', primary);
      root.style.setProperty('--bg-dark', primary);
      root.style.setProperty('--text-on-accent', primary);
    }
    if (isHex(secondary)) {
      root.style.setProperty('--color-secondary', secondary);
      root.style.setProperty('--info', secondary);
    }
    if (isHex(accent)) {
      root.style.setProperty('--color-accent', accent);
      root.style.setProperty('--accent', accent);
      root.style.setProperty('--brand-secondary', accent);
      root.style.setProperty('--accent-dark', shade(accent, -0.18));
      root.style.setProperty('--brand-secondary-strong', shade(accent, -0.18));
      root.style.setProperty('--accent-soft', tint(accent, 0.88));
      root.style.setProperty('--brand-secondary-soft', tint(accent, 0.88));
    }
  }

  private applyFavicon(url: string): void {
    if (!url || !/^https?:\/\//i.test(url)) {
      return;
    }
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      this.document.head.appendChild(link);
    }
    link.type = url.toLowerCase().endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    link.href = url;
  }

  private applyDocumentTitle(siteName: string): void {
    if (!siteName) {
      return;
    }
    const tag = this.document.querySelector('meta[property="og:site_name"]');
    tag?.setAttribute('content', siteName);
  }
}

function isHex(value: string | null | undefined): value is string {
  return !!value && /^#[0-9a-fA-F]{3,8}$/.test(value);
}

/** Mixes a hex colour toward black (amount < 0) or white (amount > 0). */
function shade(hex: string, amount: number): string {
  return mix(hex, amount < 0 ? 0 : 255, Math.abs(amount));
}

function tint(hex: string, amount: number): string {
  return mix(hex, 255, amount);
}

function mix(hex: string, target: number, amount: number): string {
  const { r, g, b } = parseHex(hex);
  const blend = (channel: number) => Math.round(channel + (target - channel) * amount);
  return `#${[blend(r), blend(g), blend(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  let value = hex.replace('#', '');
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}
