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

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Objects;
import java.util.zip.CRC32;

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
    @DisplayName("every migration applied successfully")
    void migrationsApplied() {
        var versions = jdbc.queryForList(
                "select version from flyway_schema_history where success = true order by installed_rank",
                String.class);
        // Named versions, not a count: a count passes when a migration is replaced by a
        // different one, and this assertion exists to catch a migration that silently
        // did not run. V5 added impact metrics; V6 corrects seeded navigation URLs.
        assertThat(versions).contains("1", "2", "3", "4", "5", "6", "7", "8", "9", "10");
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

    @Test
    @DisplayName("no seeded navigation or CTA points at a path the frontend does not route")
    void seededUrlsAreRoutable() {
        // V4 seeded five paths that were never routed: /our-impact, /reports,
        // /become-a-partner and two /legal/* URLs. They were invisible in a browser
        // because the SPA answers 200 for every path and renders the not-found page,
        // so nothing failed. V6 rewrites them.
        //
        // This test checks the outcome rather than the intent: after every migration,
        // the rows a reader can actually click must name a path that exists. The list
        // is duplicated from frontend/src/app/app.routes.ts by hand, which is a seam —
        // it will not notice a new route, only a broken link. check:routes covers the
        // other direction, and runs without a database.
        var routable = java.util.Set.of(
                "/", "/about", "/mission-vision", "/our-story", "/our-team",
                "/programs", "/projects", "/campaigns", "/success-stories",
                "/impact", "/volunteer", "/partner", "/news", "/events", "/gallery",
                "/annual-reports", "/financial-transparency", "/donation-information",
                "/contact", "/privacy-policy", "/terms-and-conditions", "/search");

        var ctaUrls = jdbc.queryForList(
                "select cta_url from homepage_section where cta_url is not null "
                        + "union all select secondary_cta_url from homepage_section "
                        + "where secondary_cta_url is not null",
                String.class);
        var navUrls = jdbc.queryForList(
                "select url from navigation_item where url like '/%'", String.class);

        var all = new java.util.ArrayList<String>(ctaUrls);
        all.addAll(navUrls);

        assertThat(all)
                .as("every seeded link must resolve to a route")
                .isNotEmpty()
                .allMatch(routable::contains);
    }

    @Test
    @DisplayName("no migration file was edited after it was applied")
    void appliedChecksumsMatch() throws Exception {
        // Flyway refuses to start when a migration file changes after it has been applied:
        //
        //   Migration checksum mismatch for migration version 9
        //   -> Applied to database : 1378699896
        //   -> Resolved locally    : 1642777118
        //
        // and the API restarts instead of serving. This really happened on this branch: V9
        // was corrected in place after a machine had already applied it.
        //
        // CI cannot find this alone. Every run starts from an empty database, applies and
        // validates in the same pass, so a file always matches itself. The failure appears
        // only on a machine that ran the earlier version — the machine the site is
        // demonstrated on. Hence a test rather than a note.
        var applied = jdbc.queryForList(
                "select version, checksum from flyway_schema_history "
                        + "where success and version is not null order by installed_rank");
        assertThat(applied).as("applied migrations").isNotEmpty();

        for (var row : applied) {
            String version = String.valueOf(row.get("version"));
            Integer recorded = (Integer) row.get("checksum");
            Integer onDisk = flywayChecksum(version);

            assertThat(onDisk).as("V%s is on the classpath", version).isNotNull();
            assertThat(onDisk)
                    .as("V%s was edited after it was applied — add a new migration, do not "
                            + "change one that has run", version)
                    .isEqualTo(recorded);
        }
    }

    /**
     * The checksum Flyway records: CRC32 over each line of the file, decoded as UTF-8, with
     * the line terminator removed and not re-added.
     *
     * <p>Checked against a real history row before being written here — the arithmetic
     * reproduces {@code 1378699896}, the checksum this project's database recorded for the V9
     * it applied.
     */
    private Integer flywayChecksum(String version) throws Exception {
        Path dir = Path.of(Objects.requireNonNull(getClass().getResource("/db/migration")).toURI());
        try (var files = Files.list(dir)) {
            Path file = files
                    .filter(path -> path.getFileName().toString().startsWith("V" + version + "__"))
                    .findFirst()
                    .orElse(null);
            if (file == null) {
                return null;
            }
            CRC32 crc = new CRC32();
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                crc.update(line.getBytes(StandardCharsets.UTF_8));
            }
            return (int) crc.getValue();
        }
    }

    @Test
    @DisplayName("no public listing still carries a placeholder title")
    void noPlaceholderTitles() {
        // V9 exists because every listing page was a wall of "[Sample]". The marker is
        // useful while seeding and unacceptable on a page the operator is showing someone,
        // so it is asserted against the tables the public site reads rather than against
        // one of them.
        for (String table : new String[] {"program", "project", "campaign", "news_article",
                "event", "gallery_album", "cms_page"}) {
            var count = jdbc.queryForObject(
                    "select count(*) from " + table + " where title like '[Sample]%'", Integer.class);
            assertThat(count).as(table + " placeholder titles").isZero();
        }
    }

    @Test
    @DisplayName("every listing table has rows for the public site to show")
    void publicListingsArePopulated() {
        // The programmes index rendered three empty cards because the rows had no cover
        // image; this guards the other half — a page with no rows at all renders an empty
        // state, which on a site being shown to someone looks broken rather than absent.
        for (String table : new String[] {"program", "project", "campaign", "news_article",
                "event", "gallery_album"}) {
            var count = jdbc.queryForObject("select count(*) from " + table, Integer.class);
            assertThat(count).as(table + " rows").isGreaterThanOrEqualTo(2);
        }
    }

    @Test
    @DisplayName("three hero slides exist, are visible, and carry real copy")
    void heroSlides() {
        // V7 created the rows hidden; V8 gives them copy and shows them. The homepage only
        // has arrows and dots when more than one HERO row is enabled, so a regression here
        // is invisible in the API and obvious on the page: a slideshow with one slide.
        var visibleHeroes = jdbc.queryForList(
                "select section_key from homepage_section "
                        + "where section_type = 'HERO' and enabled = true order by sort_order",
                String.class);
        assertThat(visibleHeroes).hasSize(3).startsWith("hero");

        // No placeholder copy may reach a visitor. V7's '[Sample] …' titles are exactly what
        // V8 exists to replace, so the assertion is written against the behaviour rather
        // than the migration: whatever is visible must read like a headline.
        var titles = jdbc.queryForList(
                "select title from homepage_section where section_type = 'HERO' and enabled = true",
                String.class);
        assertThat(titles).allSatisfy(title -> assertThat(title)
                .as("a visible hero headline")
                .isNotBlank()
                .doesNotContain("[Sample]"));
    }
}
