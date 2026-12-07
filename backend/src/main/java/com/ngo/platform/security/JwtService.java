package com.ngo.platform.security;

import com.ngo.platform.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Issues and validates short-lived access tokens (HS256).
 *
 * <p>The token carries the user id, session id, token version and the resolved permission
 * authorities. Permissions in the token are only a cache of the database state — role or
 * permission changes bump the token version so previously issued tokens are rejected by
 * {@link JwtAuthenticationFilter} once the session version no longer matches.
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final String CLAIM_PERMISSIONS = "perms";
    private static final String CLAIM_ROLES = "roles";
    private static final String CLAIM_SESSION_ID = "sid";
    private static final String CLAIM_NAME = "name";

    private final SecretKey key;
    private final String issuer;
    private final long accessTokenTtlSeconds;

    public JwtService(AppProperties properties) {
        this.issuer = properties.security().jwt().issuer();
        this.accessTokenTtlSeconds = properties.security().jwt().accessTokenTtlSeconds();
        this.key = Keys.hmacShaKeyFor(resolveKey(properties.security().jwt().secret()));
    }

    private static byte[] resolveKey(String configured) {
        if (configured == null || configured.isBlank()) {
            byte[] ephemeral = new byte[48];
            new SecureRandom().nextBytes(ephemeral);
            log.warn("Using an ephemeral JWT signing key — development only.");
            return ephemeral;
        }
        try {
            byte[] decoded = Base64.getDecoder().decode(configured);
            return decoded.length >= 32 ? decoded : configured.getBytes(StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return configured.getBytes(StandardCharsets.UTF_8);
        }
    }

    public record IssuedToken(String token, Instant expiresAt) {
    }

    public IssuedToken issue(Long userId, String email, String displayName, UUID sessionId,
                             List<String> roles, List<String> permissions) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(accessTokenTtlSeconds);
        String token = Jwts.builder()
                .subject(String.valueOf(userId))
                .issuer(issuer)
                .id(UUID.randomUUID().toString())
                .claim("email", email)
                .claim(CLAIM_NAME, displayName)
                .claim(CLAIM_SESSION_ID, sessionId.toString())
                .claim(CLAIM_ROLES, roles)
                .claim(CLAIM_PERMISSIONS, permissions)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
        return new IssuedToken(token, expiry);
    }

    /**
     * Parses and verifies the token. Returns {@code null} for any invalid token so callers can
     * respond with a uniform 401 without leaking which part of the token failed.
     */
    public ParsedToken parse(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(issuer)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return new ParsedToken(
                    Long.valueOf(claims.getSubject()),
                    claims.get("email", String.class),
                    claims.get(CLAIM_NAME, String.class),
                    UUID.fromString(claims.get(CLAIM_SESSION_ID, String.class)),
                    claims.get(CLAIM_ROLES, List.class),
                    claims.get(CLAIM_PERMISSIONS, List.class));
        } catch (JwtException | IllegalArgumentException ex) {
            log.debug("Rejected JWT: {}", ex.getMessage());
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    public record ParsedToken(
            Long userId,
            String email,
            String displayName,
            UUID sessionId,
            List<String> roles,
            List<String> permissions) {
    }

    public long accessTokenTtlSeconds() {
        return accessTokenTtlSeconds;
    }
}
