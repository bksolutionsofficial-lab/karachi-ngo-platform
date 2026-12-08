package com.ngo.platform.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.ngo.platform.impact.ImpactMetric;
import com.ngo.platform.impact.ImpactMetricRepository;
import com.ngo.platform.impact.ImpactMetricService;
import java.time.Instant;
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
 * The public-visibility rule for impact metrics.
 *
 * <p>These are the numbers that appear above a donation button, so the rule matters more than
 * most: a metric reaches the homepage only when an editor published it <em>and</em> recorded where
 * the figure came from. Each test below disables exactly one condition and asserts the metric
 * disappears.
 *
 * <p>Declares its own context rather than extending a shared base. Two classes sharing one
 * context configuration and one static Testcontainers field do not get one container: the
 * context is cached per configuration, and the second class ends up with a datasource pointing
 * at a container port that no longer exists — which surfaces as a 30-second
 * "Could not open JPA EntityManager" timeout rather than as anything to do with impact metrics.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
@Testcontainers
@Transactional
class ImpactMetricIT {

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
    private ImpactMetricRepository repository;

    @Autowired
    private ImpactMetricService service;

    private ImpactMetric metric(String key, long value, boolean published, String source) {
        ImpactMetric m = new ImpactMetric(key, "Label " + key, value);
        m.setPublished(published);
        m.setSource(source);
        m.setUnit("students");
        m.setSortOrder(10);
        return repository.saveAndFlush(m);
    }

    @Test
    @DisplayName("the seed ships four metrics and none of them are visible")
    void seedIsDark() {
        var seeded = repository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        assertThat(seeded).hasSize(4);
        assertThat(seeded).allMatch(m -> !m.isPubliclyVisible());
        assertThat(service.publicMetrics())
                .as("seeded rows exist so an editor has fields to fill, not figures to publish")
                .isEmpty();
    }

    @Test
    @DisplayName("a published metric without a source stays private")
    void noSourceMeansInvisible() {
        metric("no-source", 500, true, null);

        assertThat(service.publicMetrics()).isEmpty();
    }

    @Test
    @DisplayName("a sourced metric that was never published stays private")
    void unpublishedMeansInvisible() {
        metric("unpublished", 500, false, "Annual report 2025");

        assertThat(service.publicMetrics()).isEmpty();
    }

    @Test
    @DisplayName("a zero value stays private — the page shows absence, not '0 students'")
    void zeroMeansInvisible() {
        metric("zero", 0, true, "Annual report 2025");

        assertThat(service.publicMetrics()).isEmpty();
    }

    @Test
    @DisplayName("a published, sourced, non-zero metric is returned")
    void visible() {
        metric("students-visible", 1250, true, "Annual report 2025");

        var metrics = service.publicMetrics();

        assertThat(metrics).hasSize(1);
        assertThat(metrics.getFirst().key()).isEqualTo("students-visible");
        assertThat(metrics.getFirst().value()).isEqualTo(1250);
    }

    @Test
    @DisplayName("a deleted metric disappears even if it was published and sourced")
    void deletedMeansInvisible() {
        ImpactMetric m = metric("deleted", 500, true, "Annual report 2025");
        m.setDeletedAt(Instant.now());
        repository.saveAndFlush(m);

        assertThat(service.publicMetrics()).isEmpty();
    }
}
