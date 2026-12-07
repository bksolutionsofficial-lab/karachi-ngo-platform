import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SettingsService } from '../../core/services/settings.service';
import { PublicContentService } from '../../core/services/public-content.service';
import { SeoService } from '../../core/services/seo.service';
import { StructuredDataService } from '../../core/services/structured-data.service';
import { NavItem } from '../../core/models/content.models';
import { ButtonComponent } from '../../shared/components/button/button.component';

/**
 * Public site shell: sticky header with mega-ish navigation, and a rich footer.
 *
 * <p>Navigation is CMS-driven but falls back to a static menu if the API is unreachable, so the
 * site is never unusable because of a backend hiccup. The fallback deliberately lists only
 * routes that exist.
 */
@Component({
  selector: 'app-public-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss',
})
export class PublicLayoutComponent {
  protected readonly settingsService = inject(SettingsService);
  private readonly content = inject(PublicContentService);
  private readonly seo = inject(SeoService);
  private readonly structuredData = inject(StructuredDataService);

  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly navItems = signal<NavItem[]>(FALLBACK_NAV);
  protected readonly footerItems = signal<NavItem[]>(FALLBACK_FOOTER);

  protected readonly settings = this.settingsService.settings;
  protected readonly year = new Date().getFullYear();

  /** Only top-level visible items; children render as a dropdown group. */
  protected readonly topLevel = computed(() =>
    [...this.navItems()].filter((item) => item.visible).sort((a, b) => a.sortOrder - b.sortOrder),
  );

  constructor() {
    // The organisation node depends on settings, which arrive asynchronously. An effect re-emits it
    // once the branding loads, so a crawler that reads a rendered page always sees real values.
    effect(() => {
      if (this.settingsService.loaded()) {
        this.structuredData.organisation();
      }
    });

    this.content.navigation('HEADER').subscribe({
      next: (items) => {
        if (items.length) {
          this.navItems.set(items);
        }
      },
      error: () => undefined,
    });
    this.content.navigation('FOOTER').subscribe({
      next: (items) => {
        if (items.length) {
          this.footerItems.set(items);
        }
      },
      error: () => undefined,
    });
    this.seo.apply({
      title: this.settingsService.siteName(),
      description: this.settingsService.settings().seoDescription,
    });
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 12);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}

/** Used before the CMS call returns, and as a permanent fallback if the API is down. */
const FALLBACK_NAV: NavItem[] = [
  item('About', '/about'),
  item('Programs', '/programs'),
  item('Projects', '/projects'),
  item('Campaigns', '/campaigns'),
  item('Impact', '/impact'),
  item('News', '/news'),
  item('Events', '/events'),
  item('Gallery', '/gallery'),
  item('Contact', '/contact'),
];

const FALLBACK_FOOTER: NavItem[] = [
  item('Annual Reports', '/annual-reports'),
  item('Financial Transparency', '/financial-transparency'),
  item('Donation Information', '/donation-information'),
  item('Volunteer', '/volunteer'),
  item('Partner With Us', '/partner'),
  item('Privacy Policy', '/privacy-policy'),
  item('Terms & Conditions', '/terms-and-conditions'),
];

function item(label: string, url: string): NavItem {
  return {
    id: 0,
    location: 'HEADER',
    parentId: null,
    label,
    url,
    sortOrder: 0,
    visible: true,
    openNewTab: false,
    children: [],
  };
}
