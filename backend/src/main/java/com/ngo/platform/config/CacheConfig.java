package com.ngo.platform.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * In-process caching for settings and public aggregates. Deliberately small and time-bounded:
 * stale public content for a minute is acceptable, stale authorization data is not (permissions
 * are never cached).
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String SETTINGS = "settings";
    public static final String PUBLIC_CONTENT = "publicContent";

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager(SETTINGS, PUBLIC_CONTENT);
        manager.setCaffeine(Caffeine.newBuilder()
                .maximumSize(500)
                .expireAfterWrite(Duration.ofMinutes(2))
                .recordStats());
        return manager;
    }
}
