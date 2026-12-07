/**
 * Shared API contracts. These mirror the backend DTOs in
 * `com.ngo.platform.*.dto`. Keep them in sync with docs/API_DOCUMENTATION.md.
 */

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiMessage {
  message: string;
}

export interface FieldErrorDetail {
  field: string;
  message: string;
}

/** Error envelope returned by the backend's GlobalExceptionHandler. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: FieldErrorDetail[];
  traceId?: string;
}

export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type DonationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'REFUNDED';
export type PaymentMethod =
  | 'BANK_TRANSFER'
  | 'CASH'
  | 'CHEQUE'
  | 'MOBILE_WALLET'
  | 'ONLINE_GATEWAY'
  | 'OTHER';

export interface MediaItem {
  id: number;
  url: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  category: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  createdAt: string;
  uploadedBy: number | null;
}

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  designation: string | null;
  avatarUrl: string | null;
  roles: string[];
  permissions: string[];
  twoFactorEnabled: boolean;
  twoFactorRequired: boolean;
  forcePasswordChange: boolean;
  lastLoginAt: string | null;
}

export type LoginStatus = 'AUTHENTICATED' | 'TWO_FACTOR_REQUIRED';

export interface LoginResponse {
  status: LoginStatus;
  accessToken: string | null;
  expiresAt: string | null;
  tokenType: string | null;
  challengeToken: string | null;
  message: string | null;
  user: AuthUser | null;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  current: boolean;
}
