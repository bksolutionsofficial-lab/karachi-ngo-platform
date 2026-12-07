package com.ngo.platform.common.enums;

/**
 * Canonical audit action names. Stored as VARCHAR so historical rows never break
 * when a new action is introduced.
 */
public final class AuditAction {
    public static final String LOGIN_SUCCESS = "LOGIN_SUCCESS";
    public static final String LOGIN_FAILED = "LOGIN_FAILED";
    public static final String LOGIN_BLOCKED = "LOGIN_BLOCKED";
    public static final String LOGOUT = "LOGOUT";
    public static final String TOKEN_REFRESHED = "TOKEN_REFRESHED";
    public static final String TOKEN_REUSE_DETECTED = "TOKEN_REUSE_DETECTED";
    public static final String PASSWORD_CHANGED = "PASSWORD_CHANGED";
    public static final String PASSWORD_RESET_REQUESTED = "PASSWORD_RESET_REQUESTED";
    public static final String PASSWORD_RESET_COMPLETED = "PASSWORD_RESET_COMPLETED";
    public static final String TWO_FACTOR_ENABLED = "TWO_FACTOR_ENABLED";
    public static final String TWO_FACTOR_DISABLED = "TWO_FACTOR_DISABLED";
    public static final String TWO_FACTOR_FAILED = "TWO_FACTOR_FAILED";
    public static final String SESSION_REVOKED = "SESSION_REVOKED";
    public static final String SESSIONS_REVOKED_ALL = "SESSIONS_REVOKED_ALL";
    public static final String USER_CREATED = "USER_CREATED";
    public static final String USER_UPDATED = "USER_UPDATED";
    public static final String USER_STATUS_CHANGED = "USER_STATUS_CHANGED";
    public static final String USER_ROLES_CHANGED = "USER_ROLES_CHANGED";
    public static final String USER_DELETED = "USER_DELETED";
    public static final String USER_INVITED = "USER_INVITED";
    public static final String USER_UNLOCKED = "USER_UNLOCKED";
    public static final String ROLE_CREATED = "ROLE_CREATED";
    public static final String ROLE_UPDATED = "ROLE_UPDATED";
    public static final String ROLE_DELETED = "ROLE_DELETED";
    public static final String PERMISSION_CREATED = "PERMISSION_CREATED";
    public static final String PERMISSION_UPDATED = "PERMISSION_UPDATED";
    public static final String CONTENT_PUBLISHED = "CONTENT_PUBLISHED";
    public static final String CONTENT_UNPUBLISHED = "CONTENT_UNPUBLISHED";
    public static final String CONTENT_CREATED = "CONTENT_CREATED";
    public static final String CONTENT_UPDATED = "CONTENT_UPDATED";
    public static final String CONTENT_DELETED = "CONTENT_DELETED";
    public static final String MEDIA_UPLOADED = "MEDIA_UPLOADED";
    public static final String MEDIA_DELETED = "MEDIA_DELETED";
    public static final String DONATION_CREATED = "DONATION_CREATED";
    public static final String DONATION_UPDATED = "DONATION_UPDATED";
    public static final String DONATION_VERIFIED = "DONATION_VERIFIED";
    public static final String DONATION_REJECTED = "DONATION_REJECTED";
    public static final String DONATION_REFUNDED = "DONATION_REFUNDED";
    public static final String DONATION_EXPORTED = "DONATION_EXPORTED";
    public static final String VOLUNTEER_APPLICATION_REVIEWED = "VOLUNTEER_APPLICATION_REVIEWED";
    public static final String SETTINGS_UPDATED = "SETTINGS_UPDATED";
    public static final String DATA_EXPORTED = "DATA_EXPORTED";
    public static final String REPORT_DOWNLOADED = "REPORT_DOWNLOADED";
    public static final String INQUIRY_STATUS_CHANGED = "INQUIRY_STATUS_CHANGED";

    private AuditAction() {
    }
}
