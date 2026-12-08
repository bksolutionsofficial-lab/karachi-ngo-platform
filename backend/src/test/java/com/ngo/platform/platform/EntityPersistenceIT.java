package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.PostgresIntegrationTestBase;
import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.role.Role;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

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
 * <p>Transactions are opened explicitly through {@link TransactionTemplate} rather than with
 * {@code @Transactional} on the class. The base class starts the context with
 * {@code webEnvironment = RANDOM_PORT}, and Spring does not apply test-managed transactions in
 * that mode — a class-level {@code @Transactional} there fails with "Could not open JPA
 * EntityManager for transaction" instead of rolling back.
 */
class EntityPersistenceIT extends PostgresIntegrationTestBase {

    @Autowired
    private UserRepository users;

    @Autowired
    private RoleRepository roles;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private PlatformTransactionManager transactionManager;

    private TransactionTemplate transactions;

    @BeforeEach
    void transactions() {
        // Spring Boot supplies the PlatformTransactionManager but not a TransactionTemplate,
        // so the template is constructed here rather than injected.
        this.transactions = new TransactionTemplate(transactionManager);
    }

    @AfterEach
    void removeTestRows() {
        // SchemaValidationIT asserts the user table is empty, so the rows this class creates are
        // deleted rather than left to make that assertion depend on class ordering.
        transactions.executeWithoutResult(status ->
                entityManager.createQuery("delete from User u where u.email like '%.test.local'")
                        .executeUpdate());
    }

    @Test
    @DisplayName("saving a user populates the audited timestamps and returns a generated id")
    void userPersists() {
        Long id = transactions.execute(status -> {
            Role superAdmin = roles.findByCode("SUPER_ADMIN").orElseThrow();
            User user = new User("persistence@test.local", "{noop}irrelevant",
                    "Persistence", "Test");
            user.setStatus(UserStatus.ACTIVE);
            user.setRoles(Set.of(superAdmin));
            return users.saveAndFlush(user).getId();
        });

        assertThat(id).isNotNull();

        // A separate transaction, with the persistence context cleared, so what is read comes
        // from the database rather than from the in-memory instance that was just saved.
        User reloaded = transactions.execute(status -> {
            entityManager.clear();
            return users.findById(id).orElseThrow();
        });

        // The two assertions that would have caught the missing @EnableJpaAuditing.
        assertThat(reloaded.getCreatedAt())
                .as("created_at is populated by JPA auditing, not by the database default")
                .isNotNull();
        assertThat(reloaded.getUpdatedAt())
                .as("updated_at is populated by JPA auditing")
                .isNotNull();
        assertThat(reloaded.getEmail()).isEqualTo("persistence@test.local");
    }

    @Test
    @DisplayName("an update refreshes updated_at and leaves created_at alone")
    void updateAudits() {
        User saved = transactions.execute(status -> {
            User user = new User("update@test.local", "{noop}irrelevant", "Update", "Test");
            user.setStatus(UserStatus.ACTIVE);
            return users.saveAndFlush(user);
        });
        var createdAt = saved.getCreatedAt();
        var firstUpdatedAt = saved.getUpdatedAt();

        User updated = transactions.execute(status -> {
            User managed = users.findById(saved.getId()).orElseThrow();
            managed.setPhone("+92-300-0000000");
            return users.saveAndFlush(managed);
        });

        assertThat(updated.getCreatedAt()).isEqualTo(createdAt);
        assertThat(updated.getUpdatedAt()).isAfterOrEqualTo(firstUpdatedAt);
        assertThat(updated.getPhone()).isEqualTo("+92-300-0000000");
    }
}
