import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SettingsService } from './settings.service';

/**
 * Builds the browser title from route data plus the configured site name, instead of requiring
 * every component to remember to set it (and to keep it in sync with settings).
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly settings = inject(SettingsService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const routeTitle = this.buildTitle(snapshot);
    const siteName = this.settings.siteName();
    if (routeTitle) {
      this.title.setTitle(
        routeTitle.includes(siteName) ? routeTitle : `${routeTitle} · ${siteName}`,
      );
      return;
    }
    const seoTitle = this.settings.settings().seoTitle;
    this.title.setTitle(seoTitle || siteName);
  }
}
