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
import { NavItem, Program } from '../../core/models/content.models';
import { withProgrammeLinks } from './program-navigation';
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
  private bodyOverflowBeforeMenu: string | null = null;
  protected readonly programmes = signal<Program[]>([]);
  protected readonly desktopOpen = signal<number | null>(null);
  protected readonly flyoutOpen = signal<number | null>(null);
  protected readonly mobileExpanded = signal<Set<number>>(new Set());
  protected readonly navItems = signal<NavItem[]>(FALLBACK_NAV);
  protected readonly footerItems = signal<NavItem[]>(FALLBACK_FOOTER);
  protected readonly footerAbout = computed(() => {
    const copy = this.settings().footerAbout.trim();
    return /placeholder|admin panel|configured for|managed from/i.test(copy) ? '' : copy;
  });
  protected readonly footerExploreItems = computed(() =>
    this.footerItems().filter(
      (link) =>
        ![
          '/volunteer',
          '/partner',
          '/donation-information',
          '/contact',
          '/privacy-policy',
          '/terms-and-conditions',
          '/admin/login',
        ].includes(link.url),
    ),
  );

  protected readonly settings = this.settingsService.settings;
  protected readonly brandName = computed(
    () => this.settings().siteName.trim() || 'Sindh Desert Development Organization',
  );
  protected readonly brandShort = computed(() => this.settings().shortName.trim() || 'SDDO');
  protected readonly year = new Date().getFullYear();

  /** Only top-level visible items; children render as a dropdown group. */
  protected readonly topLevel = computed(() =>
    withProgrammeLinks(this.navItems(), this.programmes()).sort((a, b) => a.sortOrder - b.sortOrder),
  );

  constructor() {
    // The organisation node depends on settings, which arrive asynchronously. An effect re-emits it
    // once the branding loads, so a crawler that reads a rendered page always sees real values.
    effect(() => {
      if (this.settingsService.loaded()) {
        this.structuredData.organisation();
      }
    });

    this.content.programs().subscribe({next: programs => this.programmes.set(programs), error: () => undefined});
    this.content.navigation('HEADER').subscribe({
      next: (items) => {
        if (Array.isArray(items) && items.length) {
          this.navItems.set(items);
        }
      },
      error: () => undefined,
    });
    this.content.navigation('FOOTER').subscribe({
      next: (items) => {
        if (Array.isArray(items) && items.length) {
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

  @HostListener('document:keydown', ['$event'])
  onMenuKeydown(event: KeyboardEvent): void {
    if (!this.menuOpen()) {
      if (event.key === 'Escape' && this.desktopOpen() !== null) {
        const id = this.desktopOpen();
        this.closeDesktop();
        document.getElementById('desktop-toggle-' + id)?.focus();
      }
      return;
    }

    if (event.key === 'Escape') {
      this.closeMenu(true);
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = document.querySelectorAll<HTMLElement>(
      '#mobile-nav a[href], #mobile-nav button:not([disabled])',
    );
    const first = focusable.item(0);
    const last = focusable.item(focusable.length - 1);
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  protected openDesktop(id: number): void {
    if (this.desktopOpen() !== id) this.flyoutOpen.set(null);
    this.desktopOpen.set(id);
  }

  protected onDesktopFocusOut(event: FocusEvent): void {
    if (event.currentTarget instanceof HTMLElement && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) this.closeDesktop();
  }

  protected closeDesktop(): void {
    this.desktopOpen.set(null);
    this.flyoutOpen.set(null);
  }

  protected toggleDesktop(id: number): void {
    if (this.desktopOpen() === id) this.closeDesktop(); else this.openDesktop(id);
  }

  protected toggleMobile(id: number): void {
    this.mobileExpanded.update(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  @HostListener('document:click', ['$event'])
  protected onOutsideClick(event: Event): void {
    if (!(event.target instanceof Element) || !event.target.closest('.primary-nav')) this.closeDesktop();
  }

  toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenu(true);
      return;
    }

    this.bodyOverflowBeforeMenu = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    this.menuOpen.set(true);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.mobile-nav__close')?.focus());
  }

  closeMenu(restoreFocus = false): void {
    this.menuOpen.set(false);
    this.mobileExpanded.set(new Set());
    if (this.bodyOverflowBeforeMenu !== null) {
      document.body.style.overflow = this.bodyOverflowBeforeMenu;
      this.bodyOverflowBeforeMenu = null;
    }
    if (restoreFocus) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.menu-toggle')?.focus());
    }
  }
}

/** Used before the CMS call returns, and as a permanent fallback if the API is down. */
const FALLBACK_NAV: NavItem[] = [
  item('Home', '/'),
  item('About Us', '/about'),
  group('Our Work', '/programs', [
    item('Programmes', '/programs'),
    item('Projects', '/projects'),
    item('Campaigns', '/campaigns'),
  ]),
  group('Our Impact', '/impact', [
    item('Annual Reports', '/annual-reports'),
    item('Financial Transparency', '/financial-transparency'),
  ]),
  group('News & Events', '/news', [item('Events', '/events')]),
  group('Get Involved', '/donation-information', [
    item('Volunteer', '/volunteer'),
    item('Partner', '/partner'),
    item('Contact', '/contact'),
  ]),
];

const FALLBACK_FOOTER: NavItem[] = [
  item('About Us', '/about'),
  item('Programmes', '/programs'),
  item('Projects', '/projects'),
  item('Our Impact', '/impact'),
  item('News & Events', '/news'),
  item('Annual Reports', '/annual-reports'),
  item('Financial Transparency', '/financial-transparency'),
];

let fallbackNavigationId = 1;

function item(label: string, url: string): NavItem {
  return {
    id: fallbackNavigationId++,
    location: 'HEADER',
    parentId: null,
    label,
    url,
    sortOrder: fallbackNavigationId,
    visible: true,
    openNewTab: false,
    children: [],
  };
}

function group(label: string, url: string, children: NavItem[]): NavItem {
  const parent = item(label, url);
  return {
    ...parent,
    children: children.map((child) => ({ ...child, parentId: parent.id })),
  };
}
