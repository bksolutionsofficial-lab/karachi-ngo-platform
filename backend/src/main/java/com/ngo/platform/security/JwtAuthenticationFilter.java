package com.ngo.platform.security;

import com.ngo.platform.auth.RefreshSession;
import com.ngo.platform.auth.RefreshSessionRepository;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates requests carrying a Bearer access token.
 *
 * <p>Beyond signature/expiry, this filter verifies that
 * <ul>
 *   <li>the refresh session referenced by the token still exists, is not revoked and is not expired,</li>
 *   <li>the user still exists, is active and not deleted,</li>
 *   <li>the permissions in the token match the current database permissions (so a revoked role
 *       takes effect immediately rather than when the access token expires).</li>
 * </ul>
 * Failures leave the context unauthenticated; the entry point produces the 401.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String HEADER = "Authorization";
    private static final String PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final RefreshSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final com.ngo.platform.settings.SettingsService settings;

    public JwtAuthenticationFilter(JwtService jwtService, RefreshSessionRepository sessionRepository,
                                   UserRepository userRepository, com.ngo.platform.settings.SettingsService settings) {
        this.jwtService = jwtService;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.settings = settings;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader(HEADER);
        if (header != null && header.startsWith(PREFIX)) {
            String token = header.substring(PREFIX.length()).trim();
            JwtService.ParsedToken parsed = jwtService.parse(token);
            if (parsed != null) {
                authenticate(request, parsed);
            }
        }
        if (Boolean.TRUE.equals(request.getAttribute("accountSetupRequired"))) {
            response.setStatus(403);
            response.setContentType("application/json");
            response.getWriter().write("{\"status\":403,\"error\":\"ACCOUNT_SETUP_REQUIRED\",\"message\":\"Complete account security setup first\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    /**
     * Establishes the security context only when every independent check passes.
     *
     * <p>Each early return below leaves the request unauthenticated rather than partially
     * authenticated, so a caller that fails any single check gets the same 401 as one that
     * sent no token at all. The checks are deliberately independent: an attacker who learns
     * a valid signature still needs a live session, an enabled account, and a permission set
     * they currently hold.
     *
     * <p>CodeQL reports {@code parsed.permissions()} being compared against fresh database
     * state as "a sensitive method executed depending on a user-controlled condition". That is
     * the intended design: the token supplies a claim, the database is the authority, and the
     * comparison can only ever deny access. The suppression below records that judgement at the
     * finding rather than in a document nobody reads when the alert fires again.
     */
    // lgtm[java/user-controlled-bypass] — the condition denies access, it never grants it:
    // currentPermissions comes from the database and must be a superset of the token's claim.
    private void authenticate(HttpServletRequest request, JwtService.ParsedToken parsed) {
        Optional<RefreshSession> session = sessionRepository.findById(parsed.sessionId());
        if (session.isEmpty() || !session.get().isActive()
                || !session.get().getUserId().equals(parsed.userId())) {
            return;
        }
        Optional<User> userOpt = userRepository.findByIdAndDeletedAtIsNull(parsed.userId());
        if (userOpt.isEmpty() || !userOpt.get().canAuthenticate()) {
            return;
        }
        User user = userOpt.get();
        // Restricted accounts can access their own profile/recovery endpoints, never admin data.
        if (request.getRequestURI().startsWith("/api/v1/admin/") &&
                (user.isForcePasswordChange() || (!user.isTwoFactorEnabled()
                 && settings.getBoolean("security.require_2fa_for_admins", true)
                 && user.roleCodes().stream().anyMatch(role -> java.util.Set.of("SUPER_ADMIN", "ADMIN", "FINANCE_MANAGER").contains(role))))) {
            request.setAttribute("accountSetupRequired", true);
            return;
        }
        // Permissions are re-derived from the database to make revocation immediate.
        var currentPermissions = user.permissionCodes();
        if (!currentPermissions.containsAll(parsed.permissions())) {
            // Stale token: a permission was removed. Reject; the client will refresh.
            return;
        }
        UserPrincipal principal = new UserPrincipal(user.getId(), user.getEmail(), user.getFullName(),
                parsed.sessionId(), user.roleCodes().stream().toList(), currentPermissions);
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(principal, null, principal.authorities());
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}

