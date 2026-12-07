package com.ngo.platform.security;

import com.ngo.platform.config.AppProperties;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Component;

/**
 * In-memory fixed-window rate limiter.
 *
 * <p>Adequate for a single-instance deployment. When the platform is scaled horizontally this
 * must be replaced by a shared store (Redis) — documented in KNOWN_ISSUES. Keys combine the
 * client IP with a scope so one abusive IP cannot exhaust another endpoint's budget.
 */
@Component
public class RateLimiter {

    private record Bucket(AtomicInteger count, Instant resetAt) {
    }

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AppProperties properties;
    private Instant lastSweep = Instant.now();

    public RateLimiter(AppProperties properties) {
        this.properties = properties;
    }

    /**
     * @return true when the request is allowed.
     */
    public boolean tryAcquire(String scope, String clientKey, int limit, Duration window) {
        if (!properties.security().rateLimit().enabled()) {
            return true;
        }
        sweepIfNeeded();
        String key = scope + '|' + clientKey;
        Instant now = Instant.now();
        Bucket bucket = buckets.compute(key, (k, existing) -> {
            if (existing == null || now.isAfter(existing.resetAt())) {
                return new Bucket(new AtomicInteger(1), now.plus(window));
            }
            existing.count().incrementAndGet();
            return existing;
        });
        return bucket.count().get() <= limit;
    }

    public int authLimitPerMinute() {
        return properties.security().rateLimit().authPerMinute();
    }

    public int publicFormLimitPerHour() {
        return properties.security().rateLimit().publicFormsPerHour();
    }

    /** Removes expired buckets periodically so the map cannot grow without bound. */
    private void sweepIfNeeded() {
        Instant now = Instant.now();
        if (now.isAfter(lastSweep.plus(Duration.ofMinutes(5)))) {
            buckets.entrySet().removeIf(entry -> now.isAfter(entry.getValue().resetAt()));
            lastSweep = now;
        }
    }
}
