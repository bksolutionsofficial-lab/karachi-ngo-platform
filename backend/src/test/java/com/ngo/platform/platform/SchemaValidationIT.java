package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.PostgresIntegrationTestBase;
import com.ngo.platform.permission.PermissionRepository;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.settings.SiteSettingRepository;
import com.ngo.platform.user.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Proves the application context starts against a real PostgreSQL with the hand-written migrations,
 * and that the seed data the RBAC design depends on is actually present.
 *
 * <p>This is the cheapest test with the highest value: {@code ddl-auto: validate} makes Hibernate
 * map every entity at startup, so a column renamed in a migration without a matching entity change
 * fails here rather than on deploy.
 */
class SchemaValidationIT extends PostgresIntegrationTestBase {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private UserRepository users;

    @Autowired
    private RoleRepository roles;

    @Autowired
    private PermissionRepository permissions;

    @Autowired
    private SiteSettingRepository settings;

    @Test
    @DisplayName("the context starts and the schema validates")
    void contextLoads() {
        assertThat(jdbc.queryForObject("select count(*) from flyway_schema_history", Integer.class))
                .isPositive();
    }

    @Test
    @DisplayName("every migration V1–V4 applied successfully")
    void migrationsApplied() {
        var versions = jdbc.queryForList(
                "select version from flyway_schema_history where success = true order by installed_rank",
                String.class);
        assertThat(versions).contains("1", "2", "3", "4");
        assertThat(jdbc.queryForObject(
                "select count(*) from flyway_schema_history where success = false", Integer.class))
                .isZero();
    }

    @Test
    @DisplayName("the schema contains the tables the entity model expects")
    void expectedTables() {
        var tables = jdbc.queryForList(
                "select table_name from information_schema.tables where table_schema = 'public'",
                String.class);
        // Exactly the 33 tables the migrations create. Six names in an earlier draft of this
        // list never existed (user_session, refresh_token, password_reset_token,
        // email_invitation, event_registration, report_document); the schema uses
        // refresh_session, verification_token and transparency_report instead, and keeps
        // invitations in verification_token. page_revision, project_image and
        // totp_recovery_code were missing from the list entirely.
        assertThat(tables).contains(
                "app_user", "role", "permission", "role_permission", "user_role",
                "refresh_session", "verification_token", "totp_recovery_code", "login_history",
                "cms_page", "page_revision", "homepage_section", "navigation_item",
                "site_setting", "media",
                "program", "project", "project_category", "project_image", "campaign",
                "donor", "donation",
                "volunteer", "volunteer_application", "news_article", "news_category",
                "event", "gallery_album", "gallery_image", "transparency_report",
                "inquiry", "notification", "audit_log");
    }

    @Test
    @DisplayName("seed data: 8 system roles and the documented permission count")
    void roleSeed() {
        assertThat(roles.count()).isEqualTo(8);
        assertThat(permissions.count()).isEqualTo(51);
    }

    @Test
    @DisplayName("no user exists before bootstrap seeding, so a fresh deployment cannot be hijacked")
    void noDefaultUser() {
        assertThat(users.count()).isZero();
    }

    @Test
    @DisplayName("settings catalogue is seeded and the branding keys are public")
    void settingsSeed() {
        assertThat(settings.count()).isEqualTo(40);
        assertThat(settings.findByPublicValueTrueOrderBySettingGroupAscSortOrderAsc())
                .extracting(com.ngo.platform.settings.SiteSetting::getSettingKey)
                .contains("site.name", "contact.email", "site.color_primary")
                .doesNotContain("security.max_failed_logins");
    }
}
