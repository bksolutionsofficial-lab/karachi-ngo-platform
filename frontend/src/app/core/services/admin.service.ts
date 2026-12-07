import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuditEntry,
  DashboardData,
  LoginHistoryEntry,
  Permission,
  PermissionGroups,
  Role,
  UserDetail,
  UserSummary,
} from '../models/admin.models';
import { PageResponse } from '../models/api.models';
import { ApiService } from './api.service';

export interface UserQuery {
  q?: string;
  role?: string;
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
}

/** Admin user management API. */
@Injectable({ providedIn: 'root' })
export class UserAdminService {
  private readonly api = inject(ApiService);

  list(query: UserQuery): Observable<PageResponse<UserSummary>> {
    return this.api.get<PageResponse<UserSummary>>('/admin/users', {
      q: query.q,
      role: query.role,
      status: query.status,
      page: query.page ?? 0,
      size: query.size ?? 20,
      sort: query.sort,
    });
  }

  get(id: number): Observable<UserDetail> {
    return this.api.get<UserDetail>(`/admin/users/${id}`);
  }

  create(payload: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    designation?: string;
    roleCodes: string[];
    sendInvitation: boolean;
  }): Observable<UserDetail> {
    return this.api.post<UserDetail>('/admin/users', payload);
  }

  update(
    id: number,
    payload: { firstName: string; lastName: string; phone?: string; designation?: string },
  ): Observable<UserDetail> {
    return this.api.put<UserDetail>(`/admin/users/${id}`, payload);
  }

  updateStatus(id: number, status: string, reason?: string): Observable<UserDetail> {
    return this.api.patch<UserDetail>(`/admin/users/${id}/status`, { status, reason });
  }

  unlock(id: number): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/users/${id}/unlock`);
  }

  assignRoles(id: number, roleCodes: string[]): Observable<UserDetail> {
    return this.api.put<UserDetail>(`/admin/users/${id}/roles`, { roleCodes });
  }

  resetPassword(
    id: number,
    payload: { sendEmail: boolean; temporaryPassword?: string; forceChange: boolean },
  ): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/users/${id}/password-reset`, payload);
  }

  resetTwoFactor(id: number): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/users/${id}/reset-2fa`);
  }

  resendInvitation(id: number): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/users/${id}/invite`);
  }

  revokeSessions(id: number): Observable<{ message: string }> {
    return this.api.post<{ message: string }>(`/admin/users/${id}/revoke-sessions`);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/users/${id}`);
  }

  loginHistory(
    id: number,
    page: number,
    size: number,
  ): Observable<PageResponse<LoginHistoryEntry>> {
    return this.api.get<PageResponse<LoginHistoryEntry>>(`/admin/users/${id}/login-history`, {
      page,
      size,
    });
  }

  auditHistory(id: number, page: number, size: number): Observable<PageResponse<AuditEntry>> {
    return this.api.get<PageResponse<AuditEntry>>(`/admin/users/${id}/audit`, { page, size });
  }

  exportUrl(): string {
    return `${this.api.origin()}/api/v1/admin/users/export`;
  }

  downloadCsv(): Observable<string> {
    return this.api.getText('/admin/users/export');
  }
}

/** Roles and permission catalogue. */
@Injectable({ providedIn: 'root' })
export class RoleAdminService {
  private readonly api = inject(ApiService);

  roles(): Observable<Role[]> {
    return this.api.get<Role[]>('/admin/roles');
  }

  role(id: number): Observable<Role> {
    return this.api.get<Role>(`/admin/roles/${id}`);
  }

  create(payload: {
    code: string;
    name: string;
    description?: string;
    permissionCodes: string[];
  }): Observable<Role> {
    return this.api.post<Role>('/admin/roles', payload);
  }

  update(
    id: number,
    payload: { code: string; name: string; description?: string; permissionCodes: string[] },
  ): Observable<Role> {
    return this.api.put<Role>(`/admin/roles/${id}`, payload);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/admin/roles/${id}`);
  }

  permissions(): Observable<Permission[]> {
    return this.api.get<Permission[]>('/admin/permissions');
  }

  grouped(): Observable<PermissionGroups> {
    return this.api.get<PermissionGroups>('/admin/permissions/grouped');
  }

  createPermission(payload: {
    code: string;
    name: string;
    description?: string;
    module: string;
  }): Observable<Permission> {
    return this.api.post<Permission>('/admin/permissions', payload);
  }
}

/** Dashboard and audit trail. */
@Injectable({ providedIn: 'root' })
export class AdminInsightsService {
  private readonly api = inject(ApiService);

  dashboard(): Observable<DashboardData> {
    return this.api.get<DashboardData>('/admin/dashboard');
  }

  auditLogs(query: {
    module?: string;
    action?: string;
    actorUserId?: number;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }): Observable<PageResponse<AuditEntry>> {
    return this.api.get<PageResponse<AuditEntry>>('/admin/audit-logs', {
      module: query.module,
      action: query.action,
      actorUserId: query.actorUserId,
      from: query.from,
      to: query.to,
      page: query.page ?? 0,
      size: query.size ?? 50,
    });
  }
}
