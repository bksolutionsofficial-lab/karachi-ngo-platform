package com.ngo.platform.auth;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.auth.dto.LoginRequest;
import com.ngo.platform.auth.dto.LoginResponse;
import com.ngo.platform.auth.dto.SessionResponse;
import com.ngo.platform.auth.dto.TwoFactorSetupResponse;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.config.AppProperties;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ForbiddenException;
import com.ngo.platform.exception.UnauthorizedException;
import com.ngo.platform.exception.ApiErrorCode;
import com.ngo.platform.mail.MailService;
import com.ngo.platform.security.CaptchaService;
import com.ngo.platform.security.JwtService;
import com.ngo.platform.security.TokenUtil;
import com.ngo.platform.security.TotpService;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.settings.SettingsService;
import com.ngo.platform.user.User;
import com.ngo.platform.user.UserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Authentication, refresh-token rotation, TOTP and session management.
 *
 * <p>Security properties implemented here: generic credential errors, constant-time-ish failure
 * paths (a dummy hash is verified for unknown emails), progressive lockout, CAPTCHA gating on
 * risk, refresh reuse detection with family revocation, and audit events for every outcome.
 */
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String DUMMY_HASH = "$argon2id$v=19$m=19456,t=2,p=1$"
            + "c29tZXNhbHRzb21lc2FsdA$RdescudvJCsgt3ub+b+dWRWJTmaaJObG";

    private final UserRepository userRepository;
    private final RefreshSessionRepository sessionRepository;
    private final LoginHistoryRepository loginHistoryRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final TotpRecoveryCodeRepository recoveryCodeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TotpService totpService;
    private final CaptchaService captchaService;
    private final AuditService auditService;
    private final SettingsService settingsService;
    private final MailService mailService;
    private final AppProperties properties;

    public AuthService(UserRepository userRepository,
                       RefreshSessionRepository sessionRepository,
                       LoginHistoryRepository loginHistoryRepository,
                       VerificationTokenRepository verificationTokenRepository,
                       TotpRecoveryCodeRepository recoveryCodeRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       TotpService totpService,
                       CaptchaService captchaService,
                       AuditService auditService,
                       SettingsService settingsService,
                       MailService mailService,
                       AppProperties properties) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.loginHistoryRepository = loginHistoryRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.recoveryCodeRepository = recoveryCodeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.totpService = totpService;
        this.captchaService = captchaService;
        this.auditService = auditService;
        this.settingsService = settingsService;
        this.mailService = mailService;
        this.properties = properties;
    }

    // =================================================================
    // Login
    // =================================================================

    @Transactional(noRollbackFor = {UnauthorizedException.class, ForbiddenException.class, BusinessRuleException.class})
    public Result login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String email = normalise(request.email());
        String ip = AuditService.clientIp(httpRequest);
        String agent = truncate(httpRequest.getHeader("User-Agent"), 300);

        long recentFailures = loginHistoryRepository
                .countByEmailAttemptedIgnoreCaseAndSuccessFalseAndCreatedAtAfter(email,
                        Instant.now().minus(Duration.ofMinutes(15)));

        // Risk-based CAPTCHA: challenge only after repeated failures, unless policy forces it.
        boolean alwaysOn = settingsService.getBoolean("security.captcha_always_on", false);
        boolean captchaRequiredOnRisk = recentFailures >= 2;
        if (captchaService.isEnabled() && (alwaysOn || captchaRequiredOnRisk)) {
            captchaService.verify(request.captchaToken(), ip);
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email);
        if (userOpt.isEmpty()) {
            passwordEncoder.matches(request.password(), DUMMY_HASH);
            recordFailure(null, email, "UNKNOWN_ACCOUNT", ip, agent, httpRequest);
            throw new UnauthorizedException(ApiErrorCode.INVALID_CREDENTIALS, "Invalid email or password");
        }
        User user = userOpt.get();

        if (user.isLocked()) {
            recordFailure(user, email, "LOCKED", ip, agent, httpRequest);
            throw new BusinessRuleException(ApiErrorCode.ACCOUNT_LOCKED,
                    "This account is temporarily locked after repeated failed sign-in attempts. "
                            + "Try again later or contact an administrator.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            int threshold = settingsService.getInt("security.max_failed_logins", 5);
            int lockMinutes = settingsService.getInt("security.lockout_minutes", 15);
            user.setFailedLoginAttempts(attempts);
            user.setLastFailedLoginAt(Instant.now());
            if (attempts >= threshold) {
                user.setLockedUntil(Instant.now().plus(Duration.ofMinutes(lockMinutes)));
                user.setFailedLoginAttempts(0);
            }
            userRepository.save(user);
            recordFailure(user, email, "BAD_PASSWORD", ip, agent, httpRequest);
            throw new UnauthorizedException(ApiErrorCode.INVALID_CREDENTIALS, "Invalid email or password");
        }

        if (!user.getStatus().canAuthenticate()) {
            recordFailure(user, email, "STATUS_" + user.getStatus().name(), ip, agent, httpRequest);
            throw new ForbiddenException(ApiErrorCode.ACCOUNT_DISABLED,
                    "This account is not active. Contact an administrator.");
        }

        // Password is correct from here on.
        if (passwordEncoder.upgradeEncoding(user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);

        if (user.isTwoFactorEnabled()) {
            userRepository.save(user);
            String challenge = TokenUtil.randomToken();
            String challengeHash = TokenUtil.sha256Hex(challenge);
            // Stored as a short-lived one-time token; the prefix keeps it out of any other
            // token namespace without needing a schema change.
            verificationTokenRepository.save(new VerificationToken(user.getId(),
                    VerificationToken.Type.INVITATION, "2FA-" + challengeHash,
                    Instant.now().plus(Duration.ofMinutes(5))));
            loginHistoryRepository.save(new LoginHistory(user.getId(), email, true, "TWO_FACTOR_PENDING", ip, agent));
            return new Result(null, LoginResponse.twoFactorRequired(challenge,
                    "Enter the code from your authenticator app"));
        }

        return new Result(startSession(user, httpRequest, httpResponse), null);
    }

    @Transactional(noRollbackFor = {UnauthorizedException.class, ForbiddenException.class, BusinessRuleException.class})
    public Result verifyTwoFactor(String challengeToken, String code, HttpServletRequest httpRequest,
                                  HttpServletResponse httpResponse) {
        String ip = AuditService.clientIp(httpRequest);
        String agent = truncate(httpRequest.getHeader("User-Agent"), 300);
        String challengeHash = "2FA-" + TokenUtil.sha256Hex(challengeToken);
        VerificationToken token = verificationTokenRepository
                .findByTokenHashAndTokenType(challengeHash, VerificationToken.Type.INVITATION)
                .orElseThrow(() -> new UnauthorizedException(ApiErrorCode.INVALID_TWO_FACTOR_CODE,
                        "The sign-in challenge has expired. Please sign in again."));
        if (!token.isUsable()) {
            throw new UnauthorizedException(ApiErrorCode.INVALID_TWO_FACTOR_CODE,
                    "The sign-in challenge has expired. Please sign in again.");
        }
        User user = userRepository.findByIdAndDeletedAtIsNull(token.getUserId())
                .orElseThrow(() -> new UnauthorizedException(ApiErrorCode.INVALID_TWO_FACTOR_CODE,
                        "The sign-in challenge has expired. Please sign in again."));
        if (!user.canAuthenticate() || !user.isTwoFactorEnabled()) {
            throw new ForbiddenException(ApiErrorCode.ACCOUNT_DISABLED, "This account cannot sign in");
        }

        boolean valid = totpService.verify(user.getTwoFactorSecret(), code) || consumeRecoveryCode(user, code);
        if (!valid) {
            recordFailure(user, user.getEmail(), "BAD_2FA", ip, agent, httpRequest);
            throw new UnauthorizedException(ApiErrorCode.INVALID_TWO_FACTOR_CODE,
                    "That code is not valid. Check your authenticator app and try again.");
        }
        token.markUsed();
        verificationTokenRepository.save(token);
        loginHistoryRepository.save(new LoginHistory(user.getId(), user.getEmail(), true, null, ip, agent));
        return new Result(startSession(user, httpRequest, httpResponse), null);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    protected boolean consumeRecoveryCode(User user, String code) {
        String normalised = code.trim().toLowerCase();
        if (!normalised.matches("[0-9]{4}-[0-9]{4}")) {
            return false;
        }
        String hash = TokenUtil.sha256Hex(normalised);
        for (TotpRecoveryCode recovery : recoveryCodeRepository.findByUserIdAndUsedAtIsNull(user.getId())) {
            if (TokenUtil.constantTimeEquals(recovery.getCodeHash(), hash)) {
                recovery.markUsed();
                recoveryCodeRepository.save(recovery);
                auditService.record(AuditAction.LOGIN_SUCCESS, AuditModule.AUTH, "User", user.getId(),
                        "Signed in using a recovery code", Map.of("method", "RECOVERY_CODE"));
                return true;
            }
        }
        return false;
    }

    // =================================================================
    // Session lifecycle
    // =================================================================

    private LoginResponse startSession(User user, HttpServletRequest request, HttpServletResponse response) {
        UUID sessionId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        String rawToken = TokenUtil.randomToken();
        Instant expiresAt = Instant.now().plusSeconds(properties.security().refresh().ttlSeconds());
        sessionRepository.save(new RefreshSession(sessionId, user.getId(), familyId,
                TokenUtil.sha256Hex(rawToken), truncate(request.getHeader("User-Agent"), 300),
                AuditService.clientIp(request), expiresAt));
        writeRefreshCookie(response, rawToken, expiresAt, request);

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        List<String> roles = new ArrayList<>(user.roleCodes());
        List<String> permissions = new ArrayList<>(user.permissionCodes());
        JwtService.IssuedToken token = jwtService.issue(user.getId(), user.getEmail(), user.getFullName(),
                sessionId, roles, permissions);

        auditService.record(AuditAction.LOGIN_SUCCESS, AuditModule.AUTH, "User", user.getId(),
                "Signed in", Map.of("sessionId", sessionId.toString()));

        return LoginResponse.authenticated(token.token(), token.expiresAt(), new LoginResponse.AuthUser(
                user.getId(), user.getEmail(), user.getFirstName(), user.getLastName(), user.getDesignation(),
                null, roles, permissions, user.isTwoFactorEnabled(), requiresTwoFactorEnrolment(user),
                user.isForcePasswordChange(), user.getLastLoginAt()));
    }

    /** Rotation with reuse detection. */
    @Transactional(noRollbackFor = {UnauthorizedException.class, ForbiddenException.class, BusinessRuleException.class})
    public Result refresh(HttpServletRequest request, HttpServletResponse response) {
        String rawToken = readRefreshCookie(request);
        if (rawToken == null) {
            throw new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED, "Your session has expired. Please sign in again.");
        }
        Optional<RefreshSession> sessionOpt = sessionRepository.findByTokenHash(TokenUtil.sha256Hex(rawToken));
        if (sessionOpt.isEmpty()) {
            clearRefreshCookie(response);
            throw new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED, "Your session has expired. Please sign in again.");
        }
        RefreshSession session = sessionOpt.get();

        if (session.getRevokedAt() != null) {
            // Reuse of a rotated token: assume theft and revoke the whole family.
            sessionRepository.revokeFamily(session.getFamilyId(), "REUSE_DETECTED", Instant.now());
            auditService.recordForActor(session.getUserId(), null, AuditAction.TOKEN_REUSE_DETECTED,
                    AuditModule.AUTH, "RefreshSession", session.getId(),
                    "Refresh token reuse detected; session family revoked", null);
            clearRefreshCookie(response);
            throw new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED,
                    "Your session has expired. Please sign in again.");
        }
        if (!session.isActive()) {
            clearRefreshCookie(response);
            throw new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED, "Your session has expired. Please sign in again.");
        }

        // Idle timeout enforced against the last use of the session.
        int idleMinutes = settingsService.getInt("security.session_timeout_minutes", 30);
        Instant lastActivity = session.getLastUsedAt() != null ? session.getLastUsedAt() : session.getCreatedAt();
        if (lastActivity.plus(Duration.ofMinutes(idleMinutes)).isBefore(Instant.now())) {
            session.revoke("IDLE_TIMEOUT");
            sessionRepository.save(session);
            clearRefreshCookie(response);
            throw new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED, "You were signed out after a period of inactivity.");
        }

        User user = userRepository.findByIdAndDeletedAtIsNull(session.getUserId())
                .orElseThrow(() -> {
                    clearRefreshCookie(response);
                    return new UnauthorizedException(ApiErrorCode.SESSION_EXPIRED, "Your session has expired.");
                });
        if (!user.canAuthenticate()) {
            sessionRepository.revokeFamily(session.getFamilyId(), "USER_DISABLED", Instant.now());
            clearRefreshCookie(response);
            throw new ForbiddenException(ApiErrorCode.ACCOUNT_DISABLED, "This account is no longer active.");
        }

        // Rotate: revoke the presented row, issue a new one in the same family.
        session.revoke("ROTATED");
        session.setLastUsedAt(Instant.now());
        sessionRepository.save(session);

        UUID newSessionId = UUID.randomUUID();
        String newRawToken = TokenUtil.randomToken();
        Instant expiresAt = Instant.now().plusSeconds(properties.security().refresh().ttlSeconds());
        sessionRepository.save(new RefreshSession(newSessionId, user.getId(), session.getFamilyId(),
                TokenUtil.sha256Hex(newRawToken), session.getUserAgent(), session.getIpAddress(), expiresAt));
        writeRefreshCookie(response, newRawToken, expiresAt, request);

        JwtService.IssuedToken token = jwtService.issue(user.getId(), user.getEmail(), user.getFullName(),
                newSessionId, new ArrayList<>(user.roleCodes()), new ArrayList<>(user.permissionCodes()));
        auditService.record(AuditAction.TOKEN_REFRESHED, AuditModule.AUTH, "RefreshSession", newSessionId,
                "Access token refreshed", null);

        return new Result(LoginResponse.authenticated(token.token(), token.expiresAt(),
                currentUserView(user, newSessionId)), null);
    }

    @Transactional
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        String rawToken = readRefreshCookie(request);
        if (rawToken != null) {
            sessionRepository.findByTokenHash(TokenUtil.sha256Hex(rawToken)).ifPresent(session -> {
                sessionRepository.revokeFamily(session.getFamilyId(), "LOGOUT", Instant.now());
                auditService.recordForActor(session.getUserId(), null, AuditAction.LOGOUT, AuditModule.AUTH,
                        "RefreshSession", session.getId(), "Signed out", null);
            });
        }
        clearRefreshCookie(response);
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> listSessions(UserPrincipal principal) {
        return sessionRepository
                .findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(principal.userId(), Instant.now())
                .stream()
                .map(session -> SessionResponse.from(session, principal.sessionId()))
                .toList();
    }

    @Transactional
    public void revokeSession(UserPrincipal principal, UUID sessionId) {
        RefreshSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new com.ngo.platform.exception.ResourceNotFoundException("Session", sessionId));
        if (!session.getUserId().equals(principal.userId())) {
            // Never reveal whether another user's session id exists.
            throw new com.ngo.platform.exception.ResourceNotFoundException("Session", sessionId);
        }
        session.revoke("USER_REVOKED");
        sessionRepository.save(session);
        auditService.record(AuditAction.SESSION_REVOKED, AuditModule.AUTH, "RefreshSession", sessionId,
                "Session revoked by the account owner", null);
    }

    @Transactional
    public void revokeAllOtherSessions(UserPrincipal principal) {
        sessionRepository.revokeAllForUser(principal.userId(), "USER_REVOKED_ALL", Instant.now());
        auditService.record(AuditAction.SESSIONS_REVOKED_ALL, AuditModule.AUTH, "User", principal.userId(),
                "All sessions revoked by the account owner", null);
    }

    // =================================================================
    // 2FA lifecycle
    // =================================================================

    @Transactional(readOnly = true)
    public TwoFactorSetupResponse beginTwoFactorEnrolment(UserPrincipal principal) {
        User user = requireUser(principal.userId());
        if (user.isTwoFactorEnabled()) {
            throw new BusinessRuleException("Two-factor authentication is already enabled for this account");
        }
        String secret = totpService.generateSecret();
        List<String> codes = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            codes.add(TokenUtil.recoveryCode());
        }
        // The secret is stored unconfirmed; only confirming with a valid code activates 2FA.
        user.setTwoFactorSecret(secret);
        user.setTwoFactorEnabled(false);
        userRepository.save(user);
        recoveryCodeRepository.deleteByUserId(user.getId());
        for (String code : codes) {
            recoveryCodeRepository.save(new TotpRecoveryCode(user.getId(), TokenUtil.sha256Hex(code)));
        }
        String uri = totpService.provisioningUri(secret, user.getEmail(), properties.name());
        return new TwoFactorSetupResponse(secret, uri, codes);
    }

    @Transactional
    public void confirmTwoFactor(UserPrincipal principal, String code) {
        User user = requireUser(principal.userId());
        if (user.getTwoFactorSecret() == null) {
            throw new BusinessRuleException("Start two-factor enrolment before confirming it");
        }
        if (!totpService.verify(user.getTwoFactorSecret(), code)) {
            auditService.record(AuditAction.TWO_FACTOR_FAILED, AuditModule.SECURITY, "User", user.getId(),
                    "Incorrect code during two-factor confirmation", null);
            throw new BusinessRuleException(ApiErrorCode.INVALID_TWO_FACTOR_CODE,
                    "That code is not valid. Check the time on your device and try again.");
        }
        user.setTwoFactorEnabled(true);
        user.setTwoFactorConfirmedAt(Instant.now());
        userRepository.save(user);
        sessionRepository.revokeOthersForUser(user.getId(), principal.sessionId(), "TWO_FACTOR_ENABLED", Instant.now());
        auditService.record(AuditAction.TWO_FACTOR_ENABLED, AuditModule.SECURITY, "User", user.getId(),
                "Two-factor authentication enabled", null);
    }

    @Transactional
    public void disableTwoFactor(UserPrincipal principal, String password, String code) {
        User user = requireUser(principal.userId());
        if (settingsService.getBoolean("security.require_2fa_for_admins", true)
                && user.roleCodes().stream().anyMatch(role -> java.util.Set.of("SUPER_ADMIN", "ADMIN", "FINANCE_MANAGER").contains(role))) {
            throw new BusinessRuleException("Two-factor authentication is required for this role. Contact an administrator for recovery.");
        }
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new UnauthorizedException(ApiErrorCode.INVALID_CREDENTIALS, "The password is not correct");
        }
        if (!totpService.verify(user.getTwoFactorSecret(), code) && !consumeRecoveryCode(user, code)) {
            throw new BusinessRuleException(ApiErrorCode.INVALID_TWO_FACTOR_CODE, "That code is not valid");
        }
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        user.setTwoFactorConfirmedAt(null);
        userRepository.save(user);
        recoveryCodeRepository.deleteByUserId(user.getId());
        auditService.record(AuditAction.TWO_FACTOR_DISABLED, AuditModule.SECURITY, "User", user.getId(),
                "Two-factor authentication disabled", null);
    }

    // =================================================================
    // Password reset / change / email verification
    // =================================================================

    @Transactional
    public void requestPasswordReset(String email, String captchaToken, HttpServletRequest request) {
        if (captchaService.isEnabled()) {
            captchaService.verify(captchaToken, AuditService.clientIp(request));
        }
        // Always behave identically whether or not the account exists.
        userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalise(email)).ifPresent(user -> {
            verificationTokenRepository.deleteByUserIdAndType(user.getId(),
                    VerificationToken.Type.PASSWORD_RESET);
            String raw = TokenUtil.randomToken();
            verificationTokenRepository.save(new VerificationToken(user.getId(),
                    VerificationToken.Type.PASSWORD_RESET, TokenUtil.sha256Hex(raw),
                    Instant.now().plus(Duration.ofMinutes(30))));
            String link = properties.baseUrl() + "/admin/reset-password?token=" + raw;
            mailService.sendPasswordReset(user.getEmail(), user.getFirstName(), link);
            auditService.recordForActor(user.getId(), user.getEmail(), AuditAction.PASSWORD_RESET_REQUESTED,
                    AuditModule.AUTH, "User", user.getId(), "Password reset requested", null);
        });
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        VerificationToken verification = verificationTokenRepository
                .findByTokenHashAndTokenType(TokenUtil.sha256Hex(token), VerificationToken.Type.PASSWORD_RESET)
                .orElseThrow(() -> new BusinessRuleException("This reset link is invalid or has expired"));
        if (!verification.isUsable()) {
            throw new BusinessRuleException("This reset link is invalid or has expired");
        }
        User user = requireUser(verification.getUserId());
        applyPassword(user, newPassword);
        verification.markUsed();
        verificationTokenRepository.save(verification);
        sessionRepository.revokeAllForUser(user.getId(), "PASSWORD_RESET", Instant.now());
        auditService.recordForActor(user.getId(), user.getEmail(), AuditAction.PASSWORD_RESET_COMPLETED,
                AuditModule.AUTH, "User", user.getId(), "Password reset completed; all sessions revoked", null);
    }

    @Transactional
    public void changePassword(UserPrincipal principal, String currentPassword, String newPassword) {
        User user = requireUser(principal.userId());
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new UnauthorizedException(ApiErrorCode.INVALID_CREDENTIALS, "The current password is not correct");
        }
        validatePasswordStrength(newPassword);
        applyPassword(user, newPassword);
        sessionRepository.revokeOthersForUser(user.getId(), principal.sessionId(), "PASSWORD_CHANGED", Instant.now());
        auditService.record(AuditAction.PASSWORD_CHANGED, AuditModule.AUTH, "User", user.getId(),
                "Password changed by the account owner", null);
    }

    @Transactional(readOnly = true)
    public LoginResponse.AuthUser currentUser(UserPrincipal principal) {
        User user = requireUser(principal.userId());
        return currentUserView(user, principal.sessionId());
    }

    private LoginResponse.AuthUser currentUserView(User user, UUID sessionId) {
        return new LoginResponse.AuthUser(user.getId(), user.getEmail(), user.getFirstName(), user.getLastName(),
                user.getDesignation(), null, new ArrayList<>(user.roleCodes()),
                new ArrayList<>(user.permissionCodes()), user.isTwoFactorEnabled(),
                requiresTwoFactorEnrolment(user), user.isForcePasswordChange(), user.getLastLoginAt());
    }

    /**
     * Policy: privileged roles must use 2FA. Returns true when the account holds a privileged role
     * and still has 2FA disabled, so the SPA can force the enrolment screen.
     */
    private boolean requiresTwoFactorEnrolment(User user) {
        if (user.isTwoFactorEnabled()) {
            return false;
        }
        boolean required = settingsService.getBoolean("security.require_2fa_for_admins", true);
        if (!required) {
            return false;
        }
        return user.roleCodes().stream().anyMatch(role ->
                role.equals("SUPER_ADMIN") || role.equals("ADMIN") || role.equals("FINANCE_MANAGER"));
    }

    private void applyPassword(User user, String newPassword) {
        validatePasswordStrength(newPassword);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setPasswordChangedAt(Instant.now());
        user.setForcePasswordChange(false);
        userRepository.save(user);
    }

    /** Minimum length is enforced by validation; this rejects the most obvious weak values. */
    private void validatePasswordStrength(String password) {
        String lower = password.toLowerCase();
        List<String> blocked = List.of("password", "123456", "qwerty", "letmein", "admin123", "welcome");
        if (blocked.stream().anyMatch(lower::contains)) {
            throw new BusinessRuleException("Choose a password that does not contain a common word or sequence");
        }
        long distinct = password.chars().distinct().count();
        if (distinct < 6) {
            throw new BusinessRuleException("Choose a password with more variety of characters");
        }
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<com.ngo.platform.auth.dto.LoginHistoryResponse> loginHistory(
            UserPrincipal principal, org.springframework.data.domain.Pageable pageable) {
        return loginHistoryRepository
                .findByUserIdOrderByCreatedAtDesc(principal.userId(), pageable)
                .map(com.ngo.platform.auth.dto.LoginHistoryResponse::from);
    }

    // =================================================================
    // Helpers
    // =================================================================

    private User requireUser(Long id) {
        return userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new UnauthorizedException("Your account is no longer available"));
    }

    private void recordFailure(User user, String email, String reason, String ip, String agent,
                               HttpServletRequest request) {
        loginHistoryRepository.save(new LoginHistory(user == null ? null : user.getId(), email, false,
                reason, ip, agent));
        auditService.recordForActor(user == null ? null : user.getId(), email, AuditAction.LOGIN_FAILED,
                AuditModule.AUTH, "User", user == null ? null : user.getId(),
                "Failed sign-in attempt (" + reason + ")", null);
    }

    private void writeRefreshCookie(HttpServletResponse response, String rawToken, Instant expiresAt,
                                    HttpServletRequest request) {
        ResponseCookie cookie = ResponseCookie.from(properties.security().refresh().cookieName(), rawToken)
                .httpOnly(true)
                .secure(properties.security().refresh().cookieSecure() || request.isSecure())
                .sameSite(properties.security().refresh().cookieSameSite())
                .path("/api/v1/auth")
                .maxAge(Duration.between(Instant.now(), expiresAt))
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(properties.security().refresh().cookieName(), "")
                .httpOnly(true)
                .secure(properties.security().refresh().cookieSecure())
                .sameSite(properties.security().refresh().cookieSameSite())
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    private String readRefreshCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        String name = properties.security().refresh().cookieName();
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private static String normalise(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    private static String truncate(String value, int max) {
        return value == null ? null : (value.length() <= max ? value : value.substring(0, max));
    }

    /**
     * Result wrapper: exactly one of {@code response} or {@code challenge} is populated.
     */
    public record Result(LoginResponse response, LoginResponse challenge) {
        public boolean isChallenge() {
            return challenge != null;
        }
    }
}

