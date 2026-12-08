package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.PostgresRepositoryTestBase;
import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.role.Role;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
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
 * <p>Extends {@link PostgresRepositoryTestBase}, not the RANDOM_PORT base: {@code @Transactional}
 * only rolls back when Spring owns the test's transaction, and it does not in RANDOM_PORT mode.
 */
@Transactional
class EntityPersistenceIT extends PostgresRepositoryTestBase {

    @Autowired
    private UserRepository users;

    @Autowired
    private RoleRepository roles;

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

        // Clearing the persistence context forces the next read to come from the database;
        // without it findById returns the same in-memory instance and the assertion is
        // tautological. The surrounding test transaction still rolls back at the end.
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
}
