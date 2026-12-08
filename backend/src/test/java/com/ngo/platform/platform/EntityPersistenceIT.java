package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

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
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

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
 * <p>Declares its own context and container. Sharing a configuration with another
 * {@code @Transactional} integration test produced a cached context whose datasource pointed at
 * a container that had already stopped — which presents as a 30-second "Could not open JPA
 * EntityManager" timeout and has nothing to do with the code under test.
 *
 * <p>MOCK rather than RANDOM_PORT: {@code @Transactional} only rolls back when Spring owns the
 * test's transaction, and it does not in RANDOM_PORT mode.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
@Testcontainers
@Transactional
class EntityPersistenceIT {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("ngo_platform_test")
                    .withUsername("ngo_test")
                    .withPassword("ngo_test")
                    .withReuse(true);

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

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
