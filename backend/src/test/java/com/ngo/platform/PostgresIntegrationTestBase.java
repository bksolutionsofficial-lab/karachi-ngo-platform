package com.ngo.platform;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Base for tests that need the real database.
 *
 * <p>Why Testcontainers rather than H2: the schema is hand-written SQL with check constraints,
 * partial indexes, `TIMESTAMPTZ` columns and enum-typed text columns, and Hibernate runs with
 * {@code ddl-auto: validate}. An in-memory substitute would not validate any of that, so a broken
 * migration would pass locally and fail on deploy — which is exactly the failure this project must
 * not have.
 *
 * <p>The container is static and shared across the whole test JVM: starting PostgreSQL costs a few
 * seconds, and every test class gets a clean database through Flyway's {@code clean} between
 * contexts.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Testcontainers
public abstract class PostgresIntegrationTestBase {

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
}
