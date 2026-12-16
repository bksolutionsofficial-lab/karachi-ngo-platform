import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';
import { PermissionCode } from '../../core/models/permission.model';
import { SettingsService } from '../../core/services/settings.service';
import { OperationsAdminService } from '../../core/services/content-admin.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { BUILD_INFO } from '../../build-info';

interface NavGroup {
  label: string;
  items: NavLink[];
}

interface NotificationPreview {
  id: number;
  title: string;
  message: string;
  link: string | null;
  createdAt: string;
  read: boolean;
}

interface NavLink {
  label: string;
  path: string;
  /** Named icon, not a glyph — see shared/components/icon/icon.component.ts. */
  icon: IconName;
  permission?: PermissionCode | PermissionCode[];
  exact?: boolean;
}

/**
 * Admin shell: collapsible sidebar, sticky topbar with search and notifications, and a content
 * region.
 *
 * <p>Navigation is filtered by the signed-in user's permissions so the menu only offers screens the
 * API will actually serve. Hiding a link is cosmetic — every route is independently guarded and the
 * backend re-checks authority, so a crafted URL still fails.
 *
 * <p>The sidebar collapses to icons on medium screens and becomes a drawer on small screens, with
 * Escape closing it and focus returned to the toggle.
 */
@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly operations = inject(OperationsAdminService);
  private readonly confirm = inject(ConfirmService);
  protected readonly store = inject(AuthStore);
  protected readonly settingsService = inject(SettingsService);
  protected readonly buildInfo = BUILD_INFO;

  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileNavOpen = signal(false);
  protected readonly userMenuOpen = signal(false);
  protected readonly notificationsOpen = signal(false);
  protected readonly unreadCount = signal(0);
  protected readonly notifications = signal<NotificationPreview[]>([]);

  protected readonly navGroups = computed<NavGroup[]>(() => {
    const groups: NavGroup[] = [
      {
        label: 'Overview',
        items: [
          { label: 'Dashboard', path: '/admin', icon: 'dashboard', exact: true },
          { label: 'Notifications', path: '/admin/notifications', icon: 'bell' },
        ],
      },
      {
        label: 'Content',
        items: [
          { label: 'Pages', path: '/admin/cms/pages', icon: 'document', permission: 'VIEW_PAGE' },
          {
            label: 'Homepage',
            path: '/admin/cms/homepage',
            icon: 'dashboard',
            permission: 'VIEW_PAGE',
          },
          {
            label: 'Navigation',
            path: '/admin/cms/navigation',
            icon: 'compass',
            permission: 'VIEW_PAGE',
          },
          {
            label: 'Media library',
            path: '/admin/media',
            icon: 'gallery',
            permission: 'VIEW_MEDIA',
          },
          { label: 'Programs', path: '/admin/programs', icon: 'book', permission: 'VIEW_PROGRAM' },
          { label: 'Projects', path: '/admin/projects', icon: 'box', permission: 'VIEW_PROJECT' },
          {
            label: 'Campaigns',
            path: '/admin/campaigns',
            icon: 'compass',
            permission: 'VIEW_CAMPAIGN',
          },
          { label: 'News', path: '/admin/news', icon: 'news', permission: 'VIEW_ARTICLE' },
          { label: 'Events', path: '/admin/events', icon: 'calendar', permission: 'VIEW_EVENT' },
          { label: 'Gallery', path: '/admin/gallery', icon: 'camera', permission: 'VIEW_GALLERY' },
        ],
      },
      {
        label: 'Operations',
        items: [
          {
            label: 'Donations',
            path: '/admin/donations',
            icon: 'wallet',
            permission: ['VIEW_DONATION', 'VIEW_FINANCIALS'],
          },
          {
            label: 'Volunteers',
            path: '/admin/volunteers',
            icon: 'users',
            permission: 'VIEW_VOLUNTEER',
          },
          {
            label: 'Applications',
            path: '/admin/volunteers/applications',
            icon: 'inbox',
            permission: 'VIEW_VOLUNTEER',
          },
          {
            label: 'Inquiries',
            path: '/admin/inquiries',
            icon: 'mail',
            permission: 'VIEW_INQUIRY',
          },
          { label: 'Reports', path: '/admin/reports', icon: 'chart', permission: 'VIEW_REPORT' },
        ],
      },
      {
        label: 'Administration',
        items: [
          { label: 'Users', path: '/admin/users', icon: 'users', permission: 'VIEW_USER' },
          {
            label: 'Roles & permissions',
            path: '/admin/roles',
            icon: 'shield',
            permission: ['MANAGE_ROLES', 'MANAGE_PERMISSIONS'],
          },
          {
            label: 'Audit log',
            path: '/admin/audit-logs',
            icon: 'document',
            permission: 'VIEW_AUDIT_LOG',
          },
          {
            label: 'Settings',
            path: '/admin/settings',
            icon: 'settings',
            permission: 'MANAGE_SETTINGS',
          },
          {
            label: 'Security',
            path: '/admin/security',
            icon: 'shield',
            permission: 'MANAGE_SETTINGS',
          },
        ],
      },
    ];

    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => this.allowed(item.permission)),
      }))
      .filter((group) => group.items.length > 0);
  });

  protected readonly initials = computed(() => {
    const user = this.store.user();
    if (!user) {
      return '?';
    }
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  constructor() {
    this.loadNotifications();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.mobileNavOpen.set(false);
    this.userMenuOpen.set(false);
    this.notificationsOpen.set(false);
  }

  protected toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  protected toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => !open);
  }

  protected toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
    this.notificationsOpen.set(false);
  }

  protected toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
    this.userMenuOpen.set(false);
    if (this.notificationsOpen()) {
      this.loadNotifications();
    }
  }

  protected markAllRead(): void {
    this.operations.markAllNotificationsRead().subscribe({
      next: () => {
        this.unreadCount.set(0);
        this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
      },
    });
  }

  protected async signOut(): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Sign out?',
      message: 'You will need to sign in again to return to the administration panel.',
      confirmLabel: 'Sign out',
    });
    if (confirmed) {
      this.authService.logout();
    }
  }

  private allowed(permission?: PermissionCode | PermissionCode[]): boolean {
    if (!permission) {
      return true;
    }
    return Array.isArray(permission)
      ? this.store.canAny(...permission)
      : this.store.can(permission);
  }

  private loadNotifications(): void {
    this.operations.recentNotifications().subscribe({
      next: (payload) => {
        this.unreadCount.set(payload.unread);
        this.notifications.set(
          payload.items.map((item) => ({
            id: item.id,
            title: item.title,
            message: item.message,
            link: item.link,
            createdAt: item.createdAt,
            read: item.read,
          })),
        );
      },
      error: () => undefined,
    });
  }
}
