package com.ngo.platform.security;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * Authenticated principal placed in the SecurityContext. Deliberately minimal: it is built from
 * the verified access token, and every request re-checks the session row for revocation.
 */
public record UserPrincipal(
        Long userId,
        String email,
        String displayName,
        UUID sessionId,
        List<String> roles,
        Collection<String> permissions) {

    public Collection<GrantedAuthority> authorities() {
        return permissions.stream()
                .map(p -> (GrantedAuthority) new SimpleGrantedAuthority(p))
                .toList();
    }

    public boolean hasPermission(String permission) {
        return permissions.contains(permission);
    }

    public boolean hasRole(String role) {
        return roles.contains(role);
    }
}
