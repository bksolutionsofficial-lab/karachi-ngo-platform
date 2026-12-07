package com.ngo.platform.audit;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ngo.platform.security.CurrentUser;
import com.ngo.platform.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Writes audit entries in their own transaction so a failed business transaction still records
 * the attempt (for example a rejected privilege-escalation request).
 *
 * <p>Never pass passwords, tokens, secrets or unnecessary personal data in {@code summary} or
 * {@code metadata}.
 */
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private static final int MAX_SUMMARY = 500;

    private final AuditLogRepository repository;
    private final ObjectMapper objectMapper;

    private HttpServletRequest boundRequest;

    @Autowired
    public AuditService(AuditLogRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    /**
     * Allows non-web callers (tests, background jobs) to supply the request context explicitly.
     */
    public AuditService withRequest(HttpServletRequest request) {
        this.boundRequest = request;
        return this;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String module, String entityType, Object entityId,
                       String summary, Map<String, ?> metadata) {
        try {
            HttpServletRequest request = currentRequest();
            Optional<UserPrincipal> principal = CurrentUser.optional();
            String ip = clientIp(request);
            String agent = request == null ? null : truncate(request.getHeader("User-Agent"), 300);
            repository.save(new AuditLog(
                    principal.map(UserPrincipal::userId).orElse(null),
                    principal.map(UserPrincipal::email).orElse(null),
                    action,
                    module,
                    entityType,
                    entityId == null ? null : String.valueOf(entityId),
                    truncate(summary, MAX_SUMMARY),
                    toJson(metadata),
                    ip,
                    agent));
        } catch (RuntimeException ex) {
            // Auditing must never break the caller's flow; surface it in logs instead.
            log.error("Failed to write audit entry action={} module={}", action, module, ex);
        }
    }

    /** Records an event for an explicitly identified actor (e.g. failed login for a known user). */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordForActor(Long actorUserId, String actorEmail, String action, String module,
                               String entityType, Object entityId, String summary, Map<String, ?> metadata) {
        try {
            HttpServletRequest request = currentRequest();
            repository.save(new AuditLog(
                    actorUserId, actorEmail, action, module, entityType,
                    entityId == null ? null : String.valueOf(entityId),
                    truncate(summary, MAX_SUMMARY), toJson(metadata),
                    clientIp(request), request == null ? null : truncate(request.getHeader("User-Agent"), 300)));
        } catch (RuntimeException ex) {
            log.error("Failed to write audit entry action={} module={}", action, module, ex);
        }
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> search(String module, String action, Long actorUserId, Instant from, Instant to,
                                 Pageable pageable) {
        Specification<AuditLog> spec = Specification.where(null);
        if (module != null && !module.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("module"), module));
        }
        if (action != null && !action.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("action"), action));
        }
        if (actorUserId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("actorUserId"), actorUserId));
        }
        if (from != null) {
            spec = spec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), from));
        }
        if (to != null) {
            spec = spec.and((root, q, cb) -> cb.lessThanOrEqualTo(root.get("createdAt"), to));
        }
        return repository.findAll(spec, pageable);
    }

    @Transactional(readOnly = true)
    public java.util.List<AuditLog> recent() {
        return repository.findTop8ByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public long countLast24Hours() {
        return repository.countByCreatedAtAfter(Instant.now().minus(24, ChronoUnit.HOURS));
    }

    private HttpServletRequest currentRequest() {
        if (boundRequest != null) {
            return boundRequest;
        }
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            return attributes.getRequest();
        }
        return null;
    }

    public static String clientIp(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        // Trust proxy headers only for display purposes; authorization never depends on the IP.
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            String first = forwarded.split(",")[0].trim();
            return truncate(first, 45);
        }
        return truncate(request.getRemoteAddr(), 45);
    }

    private String toJson(Map<String, ?> metadata) {
        if (metadata == null || metadata.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(metadata);
        } catch (JsonProcessingException ex) {
            return null;
        }
    }

    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
