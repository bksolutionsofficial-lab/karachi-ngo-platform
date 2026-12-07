package com.ngo.platform.security;

import com.ngo.platform.exception.UnauthorizedException;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Convenience access to the principal of the current request. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static Optional<UserPrincipal> optional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return Optional.empty();
        }
        return Optional.of(principal);
    }

    public static UserPrincipal require() {
        return optional().orElseThrow(() -> new UnauthorizedException("Authentication required"));
    }

    public static Long id() {
        return require().userId();
    }
}
