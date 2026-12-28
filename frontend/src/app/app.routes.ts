import { Routes } from '@angular/router';
import { accountSetupGuard, authGuard, guestGuard, permissionGuard } from './core/guards/auth.guard';

/**
 * Route table.
 *
 * Every feature area is lazy-loaded so the public bundle stays small; the admin panel is a
 * separate chunk that anonymous visitors never download. Route `title` values feed the
 * PageTitleStrategy, and `data.permission` is consumed by permissionGuard (a UX hint only — the
 * API is the authority).
 *
 * The admin tree is declared before the public tree because the public tree ends in a `**` route.
 */
export const routes: Routes = [
  // ------------------------------------------------------------------ auth screens
  {
    path: 'admin/login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'admin/login/2fa',
    title: 'Two-factor verification',
    loadComponent: () =>
      import('./auth/two-factor/two-factor.component').then((m) => m.TwoFactorComponent),
  },
  {
    path: 'admin/forgot-password',
    title: 'Reset your password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
  },
  {
    path: 'admin/reset-password',
    title: 'Choose a new password',
    loadComponent: () =>
      import('./auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent,
      ),
  },
  {
    path: 'admin/accept-invitation',
    title: 'Accept your invitation',
    loadComponent: () =>
      import('./auth/accept-invitation/accept-invitation.component').then(
        (m) => m.AcceptInvitationComponent,
      ),
  },

  // ------------------------------------------------------------------ admin panel
  {
    path: 'admin',
    canActivate: [authGuard],
    canActivateChild: [accountSetupGuard],
    loadComponent: () =>
      import('./admin/layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        title: 'Dashboard',
        loadComponent: () =>
          import('./admin/pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'users',
        title: 'Users',
        canActivate: [permissionGuard('VIEW_USER')],
        loadComponent: () =>
          import('./admin/pages/users/user-list.component').then((m) => m.UserListComponent),
      },
      {
        path: 'users/new',
        title: 'Invite user',
        canActivate: [permissionGuard('MANAGE_USERS')],
        loadComponent: () =>
          import('./admin/pages/users/user-form.component').then((m) => m.UserFormComponent),
      },
      {
        path: 'users/:id',
        title: 'User detail',
        canActivate: [permissionGuard('VIEW_USER')],
        loadComponent: () =>
          import('./admin/pages/users/user-detail.component').then((m) => m.UserDetailComponent),
      },
      {
        path: 'roles',
        title: 'Roles & permissions',
        canActivate: [permissionGuard('MANAGE_ROLES', 'MANAGE_PERMISSIONS')],
        loadComponent: () =>
          import('./admin/pages/roles/role-list.component').then((m) => m.RoleListComponent),
      },
      {
        path: 'profile',
        title: 'My profile',
        loadComponent: () =>
          import('./admin/pages/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'cms/pages',
        title: 'CMS pages',
        canActivate: [permissionGuard('VIEW_PAGE')],
        loadComponent: () =>
          import('./admin/pages/cms/page-list.component').then((m) => m.CmsPageListComponent),
      },
      {
        path: 'cms/pages/new',
        title: 'New page',
        canActivate: [permissionGuard('MANAGE_PAGE')],
        loadComponent: () =>
          import('./admin/pages/cms/page-editor.component').then((m) => m.CmsPageEditorComponent),
      },
      {
        path: 'cms/pages/:id',
        title: 'Edit page',
        canActivate: [permissionGuard('MANAGE_PAGE')],
        loadComponent: () =>
          import('./admin/pages/cms/page-editor.component').then((m) => m.CmsPageEditorComponent),
      },
      {
        path: 'cms/homepage',
        title: 'Homepage content',
        canActivate: [permissionGuard('VIEW_PAGE')],
        loadComponent: () =>
          import('./admin/pages/cms/homepage-editor.component').then(
            (m) => m.HomepageEditorComponent,
          ),
      },
      {
        path: 'cms/navigation',
        title: 'Navigation',
        canActivate: [permissionGuard('VIEW_PAGE')],
        loadComponent: () =>
          import('./admin/pages/cms/navigation-editor.component').then(
            (m) => m.NavigationEditorComponent,
          ),
      },
      {
        path: 'media',
        title: 'Media library',
        canActivate: [permissionGuard('VIEW_MEDIA')],
        loadComponent: () =>
          import('./admin/pages/media/media-library.component').then(
            (m) => m.MediaLibraryComponent,
          ),
      },
      {
        path: 'programs',
        title: 'Programs',
        canActivate: [permissionGuard('VIEW_PROGRAM')],
        loadComponent: () =>
          import('./admin/pages/programs/program-list.component').then(
            (m) => m.ProgramListComponent,
          ),
      },
      {
        path: 'programs/new',
        title: 'New program',
        canActivate: [permissionGuard('MANAGE_PROGRAM')],
        loadComponent: () =>
          import('./admin/pages/programs/program-form.component').then(
            (m) => m.ProgramFormComponent,
          ),
      },
      {
        path: 'programs/:id',
        title: 'Edit program',
        canActivate: [permissionGuard('MANAGE_PROGRAM')],
        loadComponent: () =>
          import('./admin/pages/programs/program-form.component').then(
            (m) => m.ProgramFormComponent,
          ),
      },
      {
        path: 'projects',
        title: 'Projects',
        canActivate: [permissionGuard('VIEW_PROJECT')],
        loadComponent: () =>
          import('./admin/pages/projects/project-list.component').then(
            (m) => m.ProjectListComponent,
          ),
      },
      {
        path: 'projects/new',
        title: 'New project',
        canActivate: [permissionGuard('MANAGE_PROJECT')],
        loadComponent: () =>
          import('./admin/pages/projects/project-form.component').then(
            (m) => m.ProjectFormComponent,
          ),
      },
      {
        path: 'projects/:id',
        title: 'Edit project',
        canActivate: [permissionGuard('MANAGE_PROJECT')],
        loadComponent: () =>
          import('./admin/pages/projects/project-form.component').then(
            (m) => m.ProjectFormComponent,
          ),
      },
      {
        path: 'campaigns',
        title: 'Campaigns',
        canActivate: [permissionGuard('VIEW_CAMPAIGN')],
        loadComponent: () =>
          import('./admin/pages/campaigns/campaign-list.component').then(
            (m) => m.CampaignListComponent,
          ),
      },
      {
        path: 'campaigns/new',
        title: 'New campaign',
        canActivate: [permissionGuard('MANAGE_CAMPAIGN')],
        loadComponent: () =>
          import('./admin/pages/campaigns/campaign-form.component').then(
            (m) => m.CampaignFormComponent,
          ),
      },
      {
        path: 'campaigns/:id',
        title: 'Edit campaign',
        canActivate: [permissionGuard('MANAGE_CAMPAIGN')],
        loadComponent: () =>
          import('./admin/pages/campaigns/campaign-form.component').then(
            (m) => m.CampaignFormComponent,
          ),
      },
      {
        path: 'donations',
        title: 'Donations',
        canActivate: [permissionGuard('VIEW_DONATION', 'VIEW_FINANCIALS')],
        loadComponent: () =>
          import('./admin/pages/donations/donation-list.component').then(
            (m) => m.DonationListComponent,
          ),
      },
      {
        path: 'donations/new',
        title: 'Record donation',
        canActivate: [permissionGuard('MANAGE_DONATIONS')],
        loadComponent: () =>
          import('./admin/pages/donations/donation-form.component').then(
            (m) => m.DonationFormComponent,
          ),
      },
      {
        path: 'donations/:id',
        title: 'Donation detail',
        canActivate: [permissionGuard('VIEW_DONATION', 'VIEW_FINANCIALS')],
        loadComponent: () =>
          import('./admin/pages/donations/donation-detail.component').then(
            (m) => m.DonationDetailComponent,
          ),
      },
      {
        path: 'volunteers/applications',
        title: 'Volunteer applications',
        canActivate: [permissionGuard('VIEW_VOLUNTEER')],
        loadComponent: () =>
          import('./admin/pages/volunteers/application-list.component').then(
            (m) => m.ApplicationListComponent,
          ),
      },
      {
        path: 'volunteers',
        title: 'Volunteers',
        canActivate: [permissionGuard('VIEW_VOLUNTEER')],
        loadComponent: () =>
          import('./admin/pages/volunteers/volunteer-list.component').then(
            (m) => m.VolunteerListComponent,
          ),
      },
      {
        path: 'news',
        title: 'News',
        canActivate: [permissionGuard('VIEW_ARTICLE')],
        loadComponent: () =>
          import('./admin/pages/news/news-list.component').then((m) => m.NewsListComponent),
      },
      {
        path: 'news/new',
        title: 'New article',
        canActivate: [permissionGuard('MANAGE_ARTICLE')],
        loadComponent: () =>
          import('./admin/pages/news/news-form.component').then((m) => m.NewsFormComponent),
      },
      {
        path: 'news/:id',
        title: 'Edit article',
        canActivate: [permissionGuard('MANAGE_ARTICLE')],
        loadComponent: () =>
          import('./admin/pages/news/news-form.component').then((m) => m.NewsFormComponent),
      },
      {
        path: 'events',
        title: 'Events',
        canActivate: [permissionGuard('VIEW_EVENT')],
        loadComponent: () =>
          import('./admin/pages/events/event-list.component').then((m) => m.EventListComponent),
      },
      {
        path: 'events/new',
        title: 'New event',
        canActivate: [permissionGuard('MANAGE_EVENT')],
        loadComponent: () =>
          import('./admin/pages/events/event-form.component').then((m) => m.EventFormComponent),
      },
      {
        path: 'events/:id',
        title: 'Edit event',
        canActivate: [permissionGuard('MANAGE_EVENT')],
        loadComponent: () =>
          import('./admin/pages/events/event-form.component').then((m) => m.EventFormComponent),
      },
      {
        path: 'gallery',
        title: 'Gallery',
        canActivate: [permissionGuard('VIEW_GALLERY')],
        loadComponent: () =>
          import('./admin/pages/gallery/album-list.component').then((m) => m.AlbumListComponent),
      },
      {
        path: 'gallery/:id',
        title: 'Album',
        canActivate: [permissionGuard('VIEW_GALLERY')],
        loadComponent: () =>
          import('./admin/pages/gallery/album-detail.component').then(
            (m) => m.AlbumDetailComponent,
          ),
      },
      {
        path: 'reports',
        title: 'Reports',
        canActivate: [permissionGuard('VIEW_REPORT')],
        loadComponent: () =>
          import('./admin/pages/reports/report-list.component').then((m) => m.ReportListComponent),
      },
      {
        path: 'inquiries',
        title: 'Inquiries',
        canActivate: [permissionGuard('VIEW_INQUIRY')],
        loadComponent: () =>
          import('./admin/pages/inquiries/inquiry-list.component').then(
            (m) => m.InquiryListComponent,
          ),
      },
      {
        path: 'audit-logs',
        title: 'Audit log',
        canActivate: [permissionGuard('VIEW_AUDIT_LOG')],
        loadComponent: () =>
          import('./admin/pages/audit/audit-log.component').then((m) => m.AuditLogComponent),
      },
      {
        path: 'notifications',
        title: 'Notifications',
        loadComponent: () =>
          import('./admin/pages/notifications/notifications.component').then(
            (m) => m.NotificationsComponent,
          ),
      },
      {
        path: 'settings',
        title: 'Settings',
        canActivate: [permissionGuard('MANAGE_SETTINGS')],
        loadComponent: () =>
          import('./admin/pages/settings/settings.component').then((m) => m.SettingsComponent),
      },
      {
        path: 'security',
        title: 'Security settings',
        canActivate: [permissionGuard('MANAGE_SETTINGS')],
        loadComponent: () =>
          import('./admin/pages/settings/security-settings.component').then(
            (m) => m.SecuritySettingsComponent,
          ),
      },
      {
        path: 'access-denied',
        title: 'Access denied',
        loadComponent: () =>
          import('./admin/pages/access-denied/access-denied.component').then(
            (m) => m.AccessDeniedComponent,
          ),
      },
    ],
  },

  // ------------------------------------------------------------------ public site
  {
    path: '',
    loadComponent: () =>
      import('./public/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        title: 'Home',
        loadComponent: () =>
          import('./public/pages/home/home.component').then((m) => m.HomeComponent),
      },
      // The site is served at "/", but "/home" is what people type. Without this it fell
      // through to the catch-all 404 and looked like the route was broken.
      { path: 'home', redirectTo: '', pathMatch: 'full' },
      {
        path: 'about',
        title: 'About Us',
        loadComponent: () =>
          import('./public/pages/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'mission-vision',
        title: 'Mission & Vision',
        loadComponent: () =>
          import('./public/pages/mission-vision/mission-vision.component').then(
            (m) => m.MissionVisionComponent,
          ),
      },
      {
        path: 'our-story',
        title: 'Our Story',
        loadComponent: () =>
          import('./public/pages/our-story/our-story.component').then((m) => m.OurStoryComponent),
      },
      {
        path: 'our-team',
        title: 'Our Team',
        loadComponent: () =>
          import('./public/pages/our-team/our-team.component').then((m) => m.OurTeamComponent),
      },
      {
        path: 'programs',
        title: 'Programs',
        loadComponent: () =>
          import('./public/pages/programs/programs.component').then((m) => m.ProgramsComponent),
      },
      {
        path: 'programs/:slug',
        title: 'Program',
        loadComponent: () =>
          import('./public/pages/program-detail/program-detail.component').then(
            (m) => m.ProgramDetailComponent,
          ),
      },
      {
        path: 'projects',
        title: 'Projects',
        loadComponent: () =>
          import('./public/pages/projects/projects.component').then((m) => m.ProjectsComponent),
      },
      {
        path: 'projects/:slug',
        title: 'Project',
        loadComponent: () =>
          import('./public/pages/project-detail/project-detail.component').then(
            (m) => m.ProjectDetailComponent,
          ),
      },
      {
        path: 'campaigns',
        title: 'Campaigns',
        loadComponent: () =>
          import('./public/pages/campaigns/campaigns.component').then((m) => m.CampaignsComponent),
      },
      {
        path: 'campaigns/:slug',
        title: 'Campaign',
        loadComponent: () =>
          import('./public/pages/campaign-detail/campaign-detail.component').then(
            (m) => m.CampaignDetailComponent,
          ),
      },
      {
        path: 'success-stories',
        title: 'Success Stories',
        loadComponent: () =>
          import('./public/pages/success-stories/success-stories.component').then(
            (m) => m.SuccessStoriesComponent,
          ),
      },
      {
        path: 'impact',
        title: 'Our Impact',
        loadComponent: () =>
          import('./public/pages/impact/impact.component').then((m) => m.ImpactComponent),
      },
      {
        path: 'volunteer',
        title: 'Volunteer With Us',
        loadComponent: () =>
          import('./public/pages/volunteer/volunteer.component').then((m) => m.VolunteerComponent),
      },
      {
        path: 'partner',
        title: 'Partner With Us',
        loadComponent: () =>
          import('./public/pages/partner/partner.component').then((m) => m.PartnerComponent),
      },
      {
        path: 'news',
        title: 'News',
        loadComponent: () =>
          import('./public/pages/news/news.component').then((m) => m.NewsComponent),
      },
      {
        path: 'news/:slug',
        title: 'News Article',
        loadComponent: () =>
          import('./public/pages/article-detail/article-detail.component').then(
            (m) => m.ArticleDetailComponent,
          ),
      },
      {
        path: 'events',
        title: 'Events',
        loadComponent: () =>
          import('./public/pages/events/events.component').then((m) => m.EventsComponent),
      },
      {
        path: 'events/:slug',
        title: 'Event',
        loadComponent: () =>
          import('./public/pages/event-detail/event-detail.component').then(
            (m) => m.EventDetailComponent,
          ),
      },
      {
        path: 'gallery',
        title: 'Gallery',
        loadComponent: () =>
          import('./public/pages/gallery/gallery.component').then((m) => m.GalleryComponent),
      },
      {
        path: 'annual-reports',
        title: 'Annual Reports',
        loadComponent: () =>
          import('./public/pages/annual-reports/annual-reports.component').then(
            (m) => m.AnnualReportsComponent,
          ),
      },
      {
        path: 'financial-transparency',
        title: 'Financial Transparency',
        loadComponent: () =>
          import('./public/pages/financial-transparency/financial-transparency.component').then(
            (m) => m.FinancialTransparencyComponent,
          ),
      },
      {
        path: 'donation-information',
        title: 'Donation Information',
        loadComponent: () =>
          import('./public/pages/donation-information/donation-information.component').then(
            (m) => m.DonationInformationComponent,
          ),
      },
      {
        path: 'contact',
        title: 'Contact Us',
        loadComponent: () =>
          import('./public/pages/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'privacy-policy',
        title: 'Privacy Policy',
        loadComponent: () =>
          import('./public/pages/legal-page/legal-page.component').then(
            (m) => m.LegalPageComponent,
          ),
        data: { slug: 'privacy-policy' },
      },
      {
        path: 'terms-and-conditions',
        title: 'Terms & Conditions',
        loadComponent: () =>
          import('./public/pages/legal-page/legal-page.component').then(
            (m) => m.LegalPageComponent,
          ),
        data: { slug: 'terms-and-conditions' },
      },
      // Legacy legal URLs. The seeded footer navigation points at /legal/privacy-policy
      // and /legal/terms-and-conditions, while the routes above serve the same pages
      // at the root. Both must work: the seed is data an editor can edit, and a
      // link that 404s is not a palette problem.
      {
        path: 'legal/:slug',
        title: 'Legal',
        loadComponent: () =>
          import('./public/pages/legal-page/legal-page.component').then(
            (m) => m.LegalPageComponent,
          ),
      },
      // Any further CMS page an editor creates is served by this generic template.
      {
        path: 'pages/:slug',
        title: 'Page',
        data: { editorial: true },
        loadComponent: () =>
          import('./public/pages/cms-page/cms-page.component').then((m) => m.CmsPageComponent),
      },
      {
        path: 'search',
        title: 'Search',
        loadComponent: () =>
          import('./public/pages/search/search.component').then((m) => m.SearchComponent),
      },
      {
        path: '**',
        title: 'Page Not Found',
        loadComponent: () =>
          import('./public/pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
];
