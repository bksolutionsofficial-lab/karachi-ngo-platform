/** Admin-domain contracts: users, roles, permissions, audit, dashboard, settings. */

export interface UserSummary {
  id: number;
  email: string;
  fullName: string;
  designation: string | null;
  status: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  locked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  roles: string[];
}

export interface RoleRef {
  id: number;
  code: string;
  name: string;
}

export interface UserDetail {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string | null;
  designation: string | null;
  status: string;
  emailVerified: boolean;
  forcePasswordChange: boolean;
  twoFactorEnabled: boolean;
  twoFactorConfirmedAt: string | null;
  locked: boolean;
  lockedUntil: string | null;
  failedLoginAttempts: number;
  lastLoginAt: string | null;
  lastFailedLoginAt: string | null;
  passwordChangedAt: string | null;
  createdAt: string;
  updatedAt: string;
  roles: RoleRef[];
  permissions: string[];
  activeSessions: number;
}

export interface Role {
  id: number;
  code: string;
  name: string;
  description: string | null;
  systemRole: boolean;
  userCount: number;
  permissions: string[];
}

export interface Permission {
  id: number;
  code: string;
  name: string;
  description: string | null;
  module: string;
}

export type PermissionGroups = Record<string, Permission[]>;

export interface AuditEntry {
  id: number;
  actorUserId: number | null;
  actorEmail: string | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export interface UserAuditEntry {
  id: number;
  action: string;
  module: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export interface LoginHistoryEntry {
  id: number;
  emailAttempted: string;
  success: boolean;
  failureReason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalProjects: number;
    publishedProjects: number;
    publishedPrograms: number;
    publishedCampaigns: number;
    publishedArticles: number;
    verifiedDonationTotal: number;
    pendingDonations: number;
    newInquiries: number;
    pendingVolunteerApplications: number;
    totalVolunteers: number;
    publishedReports: number;
    mediaItems: number;
    unreadNotifications: number;
    auditEvents24h: number;
  };
  recentActivity: {
    id: number;
    action: string;
    module: string;
    summary: string;
    actorEmail: string | null;
    createdAt: string;
  }[];
  pendingWork: {
    type: string;
    label: string;
    count: number;
    link: string;
  }[];
  upcomingEvents: {
    id: number;
    title: string;
    startsAt: string;
    location: string | null;
  }[];
}

export interface SettingItem {
  id: number;
  key: string;
  value: string | null;
  type: string;
  group: string;
  label: string;
  description: string | null;
  publicValue: boolean;
  sortOrder: number;
}

export type SettingsMap = Record<string, string>;
