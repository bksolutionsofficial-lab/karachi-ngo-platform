package com.ngo.platform;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Base for tests that write to the real database.
 *
 * <p>Deliberately separate from {@link PostgresIntegrationTestBase}, which uses
 * {@code webEnvironment = RANDOM_PORT}. Spring does not apply test-managed transactions in that
 * mode — a class-level {@code @Transactional} there fails with "Could not open JPA EntityManager
 * for transaction" rather than rolling back — so anything that needs rollback must start the
 * context without a real server.
 *
 * <p>The container is declared exactly as in the other base class: same image, same credentials,
 * same {@code @DynamicPropertySource}. Two bases, one reason — the web environment.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
@Testcontainers
public abstract class PostgresRepositoryTestBase {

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
