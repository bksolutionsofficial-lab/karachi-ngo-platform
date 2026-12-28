import { Injectable, inject } from '@angular/core';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SettingsService } from './settings.service';
import { SeoService } from './seo.service';

@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly settings = inject(SettingsService);
  private readonly seo = inject(SeoService);
  override updateTitle(snapshot: RouterStateSnapshot): void {
    if (this.seo.appliedForCurrentNavigation()) return;
    const path = snapshot.url.split(/[?#]/)[0];
    const noIndex = /^\/(admin|search)(\/|$)/.test(path) || this.buildTitle(snapshot) === 'Page Not Found';
    this.seo.apply({
      title: this.buildTitle(snapshot) || this.settings.settings().seoTitle || this.settings.siteName(),
      path, noIndex,
    });
  }
}
