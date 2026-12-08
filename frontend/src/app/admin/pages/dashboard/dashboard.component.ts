import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AdminInsightsService } from '../../../core/services/admin.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { DashboardData } from '../../../core/models/admin.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { IconComponent, IconName } from '../../../shared/components/icon/icon.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AlertComponent } from '../../../shared/components/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';

interface Metric {
  label: string;
  value: number;
  icon: IconName;
  hint?: string;
  prefix?: string;
}

/**
 * Dashboard.
 *
 * <p>Every number on this page is a live aggregate from `GET /admin/dashboard`. There are no
 * placeholder cards and no client-side arithmetic over cached lists: if a metric is not permitted
 * for the current role the API returns zero **and** the affected cards are hidden, so an
 * unauthorised user never sees a misleading "0" where real data exists.
 */
@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    PageHeaderComponent,
    StatCardComponent,
    IconComponent,
    SkeletonComponent,
    EmptyStateComponent,
    AlertComponent,
    ButtonComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly insights = inject(AdminInsightsService);
  protected readonly store = inject(AuthStore);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly data = signal<DashboardData | null>(null);
  protected readonly greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return 'Good morning';
    }
    return hour < 18 ? 'Good afternoon' : 'Good evening';
  });

  protected readonly firstName = computed(() => this.store.user()?.firstName ?? 'there');

  /** Content metrics — visible to anyone who can see the dashboard. */
  protected readonly contentMetrics = computed<Metric[]>(() => {
    const stats = this.data()?.stats;
    if (!stats) {
      return [];
    }
    return [
      { label: 'Published programmes', value: stats.publishedPrograms, icon: 'book' },
      { label: 'Live projects', value: stats.publishedProjects, icon: 'box' },
      { label: 'Open campaigns', value: stats.publishedCampaigns, icon: 'compass' },
      { label: 'Published articles', value: stats.publishedArticles, icon: 'news' },
    ];
  });

  /** Finance metrics — only for roles holding donation/financial permission. */
  protected readonly financeMetrics = computed<Metric[]>(() => {
    if (!this.store.canAny('VIEW_DONATION', 'VIEW_FINANCIALS')) {
      return [];
    }
    const stats = this.data()?.stats;
    if (!stats) {
      return [];
    }
    return [
      {
        label: 'Verified donations',
        value: stats.verifiedDonationTotal,
        icon: 'wallet',
        prefix: 'PKR',
        hint: 'verified only',
      },
      { label: 'Awaiting verification', value: stats.pendingDonations, icon: 'clock' },
    ];
  });

  /** Operational metrics — permission-gated the same way as the API. */
  protected readonly operationsMetrics = computed<Metric[]>(() => {
    const stats = this.data()?.stats;
    if (!stats) {
      return [];
    }
    const metrics: Metric[] = [];
    if (this.store.can('VIEW_INQUIRY')) {
      metrics.push({ label: 'New inquiries', value: stats.newInquiries, icon: 'mail' });
    }
    if (this.store.can('VIEW_VOLUNTEER')) {
      metrics.push(
        { label: 'Pending applications', value: stats.pendingVolunteerApplications, icon: 'inbox' },
        { label: 'Active volunteers', value: stats.totalVolunteers, icon: 'users' },
      );
    }
    return metrics;
  });

  protected readonly adminMetrics = computed<Metric[]>(() => {
    const stats = this.data()?.stats;
    if (!stats) {
      return [];
    }
    const metrics: Metric[] = [];
    if (this.store.can('VIEW_USER')) {
      metrics.push(
        { label: 'Total staff accounts', value: stats.totalUsers, icon: 'users' },
        { label: 'Active accounts', value: stats.activeUsers, icon: 'check' },
      );
    }
    if (this.store.can('VIEW_AUDIT_LOG')) {
      metrics.push({ label: 'Audit events (24h)', value: stats.auditEvents24h, icon: 'document' });
    }
    return metrics;
  });

  protected readonly hasAnyMetrics = computed(
    () =>
      this.contentMetrics().length +
        this.financeMetrics().length +
        this.operationsMetrics().length +
        this.adminMetrics().length >
      0,
  );

  protected readonly pendingWork = computed(() => this.data()?.pendingWork ?? []);
  protected readonly recentActivity = computed(() => this.data()?.recentActivity ?? []);
  protected readonly upcomingEvents = computed(() => this.data()?.upcomingEvents ?? []);

  constructor() {
    this.load();
  }

  protected reload(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.insights
      .dashboard()
      .pipe(catchError(() => of(null)))
      .subscribe((data) => {
        this.loading.set(false);
        if (!data) {
          this.failed.set(true);
          return;
        }
        this.data.set(data);
      });
  }
}
