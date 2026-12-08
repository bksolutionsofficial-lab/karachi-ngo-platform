package com.ngo.platform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Application entry point.
 *
 * <p>Component scanning starts here, at the root package, so every module under
 * {@code com.ngo.platform} is picked up. The annotations below are deliberate:
 *
 * <ul>
 *   <li>{@code @EnableCaching} — settings and homepage sections are read on every public page.</li>
 *   <li>{@code @EnableScheduling} — retention jobs (expired sessions, stale tokens, upload temp
 *       files) run in-process; a single instance owns them.</li>
 *   <li>{@code @EnableAsync} — notification fan-out and mail delivery must not block a request.</li>
 *   <li>{@code @ConfigurationPropertiesScan} — binds {@code app.*} into {@code AppProperties},
 *       which is immutable and validated by the startup checker.</li>
 *   <li>{@code @EnableJpaAuditing} — {@code BaseEntity} declares {@code @CreatedDate} and
 *       {@code @LastModifiedDate} and registers {@code AuditingEntityListener}, but without this
 *       annotation the listener is inert: the timestamp fields stay null and every insert into a
 *       table whose {@code created_at} is NOT NULL fails. The database's {@code DEFAULT now()}
 *       does not rescue it, because Hibernate includes both columns in the INSERT with explicit
 *       nulls. Compilation and the unit tests cannot see this — only persistence can.</li>
 * </ul>
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableCaching
@EnableScheduling
@EnableAsync
@EnableJpaAuditing
public class NgoPlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(NgoPlatformApplication.class, args);
    }
}
