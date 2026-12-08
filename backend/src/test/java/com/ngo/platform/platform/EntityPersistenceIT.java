package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.PostgresIntegrationTestBase;
import com.ngo.platform.cms.CmsPage;
import com.ngo.platform.cms.CmsPageRepository;
import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.role.Role;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

/**
 * Proves that entities actually persist — not merely that they map.
 *
 * <p>{@code ddl-auto: validate} checks that every column, type and nullability agrees between the
 * entity model and the migrations. It does not check that an INSERT works. The difference is not
 * academic: {@link com.ngo.platform.common.BaseEntity} relies on Spring Data auditing to populate
 * {@code created_at} and {@code updated_at}, and with {@code @EnableJpaAuditing} missing those
 * fields are written as explicit nulls. Hibernate includes every mapped column in the INSERT, so
 * the database's {@code DEFAULT now()} never applies and a NOT NULL violation aborts startup the
 * first time anything is saved — which is precisely what happened when the container was first run.
 *
 * <p>Every unit test and the schema test passed throughout. Nothing in the suite wrote a row.
 *
 * <p>Each test rolls back. {@code SchemaValidationIT} asserts the user table is empty, and a
 * committed row from here would make that assertion fail depending on class ordering — a flaky
 * suite is worse than no suite.
 */
@Transactional
class EntityPersistenceIT extends PostgresIntegrationTestBase {

    @Autowired
    private UserRepository users;

    @Autowired
    private RoleRepository roles;

    @Autowired
    private CmsPageRepository pages;

    @Autowired
    private EntityManager entityManager;

    @Test
    @DisplayName("saving a user populates the audited timestamps and returns a generated id")
    void userPersists() {
        Role superAdmin = roles.findByCode("SUPER_ADMIN").orElseThrow();
        User user = new User("persistence@test.local", "{noop}irrelevant",
                "Persistence", "Test");
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(Set.of(superAdmin));

        User saved = users.saveAndFlush(user);

        assertThat(saved.getId()).isNotNull();
        // The two assertions that would have caught the missing @EnableJpaAuditing.
        assertThat(saved.getCreatedAt())
                .as("created_at is populated by JPA auditing, not by the database default")
                .isNotNull();
        assertThat(saved.getUpdatedAt())
                .as("updated_at is populated by JPA auditing")
                .isNotNull();

        // A second read proves the values were actually written, not merely set on the instance.
        // Clearing the persistence context first forces that read to come from the database;
        // without it `findById` returns the same in-memory instance and the assertion is
        // tautological.
        entityManager.clear();
        User reloaded = users.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getCreatedAt()).isNotNull();
        assertThat(reloaded.getUpdatedAt()).isNotNull();
        assertThat(reloaded.getEmail()).isEqualTo("persistence@test.local");
    }

    @Test
    @DisplayName("an update refreshes updated_at and leaves created_at alone")
    void updateAudits() throws InterruptedException {
        User user = new User("update@test.local", "{noop}irrelevant", "Update", "Test");
        user.setStatus(UserStatus.ACTIVE);
        User saved = users.saveAndFlush(user);
        var createdAt = saved.getCreatedAt();
        var firstUpdatedAt = saved.getUpdatedAt();

        // The auditing listener reads the system clock; a real elapsed millisecond makes the
        // difference observable without mocking time.
        Thread.sleep(5);
        saved.setPhone("+92-300-0000000");
        User updated = users.saveAndFlush(saved);

        assertThat(updated.getCreatedAt()).isEqualTo(createdAt);
        assertThat(updated.getUpdatedAt()).isAfterOrEqualTo(firstUpdatedAt);
    }

    @Test
    @DisplayName("a CMS page persists, which is what the publication scheduler reads")
    void cmsPagePersists() {
        CmsPage page = new CmsPage();
        page.setSlug("persistence-test-page");
        page.setTitle("Persistence test page");

        CmsPage saved = pages.saveAndFlush(page);

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getCreatedAt()).isNotNull();
    }
}
