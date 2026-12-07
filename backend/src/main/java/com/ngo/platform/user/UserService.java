package com.ngo.platform.user;

import com.ngo.platform.audit.AuditService;
import com.ngo.platform.auth.RefreshSessionRepository;
import com.ngo.platform.auth.VerificationToken;
import com.ngo.platform.auth.VerificationTokenRepository;
import com.ngo.platform.auth.dto.InvitationAcceptRequest;
import com.ngo.platform.common.enums.AuditAction;
import com.ngo.platform.common.enums.AuditModule;
import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.config.AppProperties;
import com.ngo.platform.exception.BusinessRuleException;
import com.ngo.platform.exception.ConflictException;
import com.ngo.platform.exception.ForbiddenException;
import com.ngo.platform.exception.ResourceNotFoundException;
import com.ngo.platform.exception.ApiErrorCode;
import com.ngo.platform.mail.MailService;
import com.ngo.platform.role.Role;
import com.ngo.platform.role.RoleRepository;
import com.ngo.platform.security.CurrentUser;
import com.ngo.platform.security.TokenUtil;
import com.ngo.platform.security.TotpService;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.user.dto.AdminPasswordResetRequest;
import com.ngo.platform.user.dto.AssignRolesRequest;
import com.ngo.platform.user.dto.CreateUserRequest;
import com.ngo.platform.user.dto.UpdateUserRequest;
import com.ngo.platform.user.dto.UserDetailResponse;
import com.ngo.platform.user.dto.UserSummaryResponse;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Staff user lifecycle.
 *
 * <p>Invariants enforced here (and covered by tests):
 * <ul>
 *   <li>An actor can only grant roles whose permissions are a subset of the actor's own — no
 *       privilege escalation, even for SUPER_ADMIN, via the explicit self-role guard.</li>
 *   <li>The last active SUPER_ADMIN cannot be deactivated, suspended, deleted, locked or de-roled.</li>
 *   <li>Passwords are never returned and hashes never leave this layer.</li>
 *   <li>Every mutation is audited.</li>
 * </ul>
 */
@Service
public class UserService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final AuditService auditService;
    private final AppProperties properties;

    public UserService(UserRepository userRepository, RoleRepository roleRepository,
                       VerificationTokenRepository verificationTokenRepository,
                       RefreshSessionRepository refreshSessionRepository,
                       PasswordEncoder passwordEncoder, MailService mailService,
                       AuditService auditService, AppProperties properties) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.refreshSessionRepository = refreshSessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
        this.auditService = auditService;
        this.properties = properties;
    }

    // =================================================================
    // Queries
    // =================================================================

    @Transactional(readOnly = true)
    public Page<UserSummaryResponse> search(String query, String roleCode, UserStatus status, Pageable pageable) {
        Specification<User> spec = (root, q, cb) -> cb.isNull(root.get("deletedAt"));
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("email")), like),
                    cb.like(cb.lower(root.get("firstName")), like),
                    cb.like(cb.lower(root.get("lastName")), like)));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (roleCode != null && !roleCode.isBlank()) {
            spec = spec.and((root, q, cb) -> {
                var subquery = q.subquery(Long.class);
                var roleRoot = subquery.from(Role.class);
                subquery.select(roleRoot.get("id")).where(cb.equal(roleRoot.get("code"), roleCode));
                return root.get("roles").in(subquery);
            });
        }
        return userRepository.findAll(spec, pageable).map(UserSummaryResponse::from);
    }

    @Transactional(readOnly = true)
    public UserDetailResponse get(Long id) {
        User user = require(id);
        long sessions = refreshSessionRepository
                .countByUserIdAndRevokedAtIsNullAndExpiresAtAfter(id, Instant.now());
        return UserDetailResponse.from(user, sessions);
    }

    @Transactional(readOnly = true)
    public User getEntity(Long id) {
        return require(id);
    }

    // =================================================================
    // Creation & invitation
    // =================================================================

    @Transactional
    public UserDetailResponse create(CreateUserRequest request, UserPrincipal actor) {
        String email = normalise(request.email());
        if (userRepository.existsByEmailIgnoreCaseAndDeletedAtIsNull(email)) {
            throw new ConflictException("An account with this email address already exists");
        }
        Set<Role> roles = resolveRoles(request.roleCodes());
        assertCanGrant(actor, roles);

        String temporaryPassword = request.sendInvitation() ? randomPassword() : randomPassword();
        User user = new User(email, passwordEncoder.encode(temporaryPassword), request.firstName().trim(),
                request.lastName().trim());
        user.setPhone(blankToNull(request.phone()));
        user.setDesignation(blankToNull(request.designation()));
        user.setStatus(request.sendInvitation() ? UserStatus.PENDING : UserStatus.ACTIVE);
        user.setEmailVerified(!request.sendInvitation());
        user.setForcePasswordChange(true);
        user.setCreatedBy(actor.userId());
        user.setUpdatedBy(actor.userId());
        user.setRoles(roles);
        // Password hash is replaced/ignored below; the random value never leaves this method.
        user.setPasswordHash(passwordEncoder.encode(randomPassword()));
        userRepository.save(user);

        if (request.sendInvitation()) {
            issueInvitation(user);
            auditService.record(AuditAction.USER_INVITED, AuditModule.USERS, "User", user.getId(),
                    "Invited " + user.getEmail(), Map.of("roles", roleCodes(roles)));
        } else {
            auditService.record(AuditAction.USER_CREATED, AuditModule.USERS, "User", user.getId(),
                    "Created " + user.getEmail(), Map.of("roles", roleCodes(roles)));
        }
        return UserDetailResponse.from(user, 0);
    }

    @Transactional
    public void resendInvitation(Long userId, UserPrincipal actor) {
        User user = require(userId);
        if (user.getStatus() != UserStatus.PENDING) {
            throw new BusinessRuleException("Only accounts awaiting activation can be re-invited");
        }
        assertNotSelf(actor, user, "re-invite");
        assertCanGrant(actor, user.getRoles());
        issueInvitation(user);
        auditService.record(AuditAction.USER_INVITED, AuditModule.USERS, "User", user.getId(),
                "Re-sent invitation to " + user.getEmail(), null);
    }

    private void issueInvitation(User user) {
        verificationTokenRepository.deleteByUserIdAndType(user.getId(), VerificationToken.Type.INVITATION);
        String raw = TokenUtil.randomToken();
        verificationTokenRepository.save(new VerificationToken(user.getId(),
                VerificationToken.Type.INVITATION, TokenUtil.sha256Hex(raw),
                Instant.now().plus(Duration.ofHours(72))));
        String link = properties.baseUrl() + "/admin/accept-invitation?token=" + raw;
        mailService.sendInvitation(user.getEmail(), user.getFirstName(), link);
    }

    @Transactional
    public void acceptInvitation(InvitationAcceptRequest request) {
        VerificationToken token = verificationTokenRepository
                .findByTokenHashAndTokenType(TokenUtil.sha256Hex(request.token()), VerificationToken.Type.INVITATION)
                .orElseThrow(() -> new BusinessRuleException("This invitation is invalid or has expired"));
        if (!token.isUsable()) {
            throw new BusinessRuleException("This invitation is invalid or has expired");
        }
        User user = require(token.getUserId());
        if (user.getStatus() != UserStatus.PENDING) {
            throw new BusinessRuleException("This invitation has already been used");
        }
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setPasswordChangedAt(Instant.now());
        user.setStatus(UserStatus.ACTIVE);
        user.setEmailVerified(true);
        user.setForcePasswordChange(false);
        userRepository.save(user);
        token.markUsed();
        verificationTokenRepository.save(token);
        auditService.recordForActor(user.getId(), user.getEmail(), AuditAction.USER_UPDATED, AuditModule.USERS,
                "User", user.getId(), "Invitation accepted and account activated", null);
    }

    // =================================================================
    // Updates
    // =================================================================

    @Transactional
    public UserDetailResponse update(Long id, UpdateUserRequest request, UserPrincipal actor) {
        User user = require(id);
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPhone(blankToNull(request.phone()));
        user.setDesignation(blankToNull(request.designation()));
        user.setUpdatedBy(actor.userId());
        userRepository.save(user);
        auditService.record(AuditAction.USER_UPDATED, AuditModule.USERS, "User", user.getId(),
                "Updated profile of " + user.getEmail(), null);
        return get(id);
    }

    @Transactional
    public UserDetailResponse updateStatus(Long id, UserStatus status, String reason, UserPrincipal actor) {
        User user = require(id);
        if (user.getStatus() == status) {
            return get(id);
        }
        protectLastSuperAdmin(user, "change the status of");
        if (status != UserStatus.ACTIVE) {
            refreshSessionRepository.revokeAllForUser(user.getId(), "STATUS_CHANGE", Instant.now());
        }
        UserStatus previous = user.getStatus();
        user.setStatus(status);
        user.setUpdatedBy(actor.userId());
        userRepository.save(user);
        auditService.record(AuditAction.USER_STATUS_CHANGED, AuditModule.USERS, "User", user.getId(),
                "Status changed from " + previous + " to " + status, Map.of("reason", reason == null ? "" : reason));
        return get(id);
    }

    @Transactional
    public void unlock(Long id, UserPrincipal actor) {
        User user = require(id);
        user.setLockedUntil(null);
        user.setFailedLoginAttempts(0);
        user.setUpdatedBy(actor.userId());
        userRepository.save(user);
        auditService.record(AuditAction.USER_UNLOCKED, AuditModule.USERS, "User", user.getId(),
                "Account unlocked for " + user.getEmail(), null);
    }

    @Transactional
    public UserDetailResponse assignRoles(Long id, AssignRolesRequest request, UserPrincipal actor) {
        User user = require(id);
        Set<Role> requested = resolveRoles(request.roleCodes());
        assertCanGrant(actor, requested);
        boolean removesSuperAdmin = user.roleCodes().contains("SUPER_ADMIN")
                && requested.stream().noneMatch(role -> role.getCode().equals("SUPER_ADMIN"));
        if (removesSuperAdmin) {
            protectLastSuperAdmin(user, "remove the super administrator role from");
            if (actor.userId().equals(user.getId())) {
                throw new BusinessRuleException(ApiErrorCode.PRIVILEGE_ESCALATION,
                        "You cannot remove your own super administrator role");
            }
        }
        Set<String> before = user.roleCodes();
        user.setRoles(requested);
        user.setUpdatedBy(actor.userId());
        userRepository.save(user);
        auditService.record(AuditAction.USER_ROLES_CHANGED, AuditModule.USERS, "User", user.getId(),
                "Roles changed for " + user.getEmail(),
                Map.of("before", before, "after", roleCodes(requested)));
        return get(id);
    }

    @Transactional
    public void adminResetPassword(Long id, AdminPasswordResetRequest request, UserPrincipal actor) {
        User user = require(id);
        assertNotSelf(actor, user, "reset the password of");
        protectLastSuperAdmin(user, "reset the password of");
        if (!request.sendEmail() && (request.temporaryPassword() == null
                || request.temporaryPassword().length() < 12)) {
            throw new BusinessRuleException("Provide a temporary password of at least 12 characters "
                    + "or choose to send a reset email");
        }
        refreshSessionRepository.revokeAllForUser(user.getId(), "ADMIN_RESET", Instant.now());
        if (request.sendEmail()) {
            verificationTokenRepository.deleteByUserIdAndType(user.getId(), VerificationToken.Type.PASSWORD_RESET);
            String raw = TokenUtil.randomToken();
            verificationTokenRepository.save(new VerificationToken(user.getId(),
                    VerificationToken.Type.PASSWORD_RESET, TokenUtil.sha256Hex(raw),
                    Instant.now().plus(Duration.ofMinutes(30))));
            mailService.sendPasswordReset(user.getEmail(), user.getFirstName(),
                    properties.baseUrl() + "/admin/reset-password?token=" + raw);
        } else {
            user.setPasswordHash(passwordEncoder.encode(request.temporaryPassword()));
            user.setPasswordChangedAt(Instant.now());
            user.setForcePasswordChange(request.forceChange());
            userRepository.save(user);
        }
        auditService.record(AuditAction.PASSWORD_RESET_REQUESTED, AuditModule.USERS, "User", user.getId(),
                request.sendEmail() ? "Reset email sent" : "Temporary password set (forced change: "
                        + request.forceChange() + ")", null);
    }

    @Transactional
    public void resetTwoFactor(Long id, UserPrincipal actor) {
        User user = require(id);
        assertCanGrant(actor, user.getRoles());
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        user.setTwoFactorConfirmedAt(null);
        userRepository.save(user);
        auditService.record(AuditAction.TWO_FACTOR_DISABLED, AuditModule.SECURITY, "User", user.getId(),
                "Two-factor authentication reset by an administrator", null);
    }

    @Transactional
    public void revokeSessions(Long id, UserPrincipal actor) {
        require(id);
        refreshSessionRepository.revokeAllForUser(id, "ADMIN_REVOKED", Instant.now());
        auditService.record(AuditAction.SESSIONS_REVOKED_ALL, AuditModule.SECURITY, "User", id,
                "All sessions revoked by an administrator", null);
    }

    @Transactional
    public void softDelete(Long id, UserPrincipal actor) {
        User user = require(id);
        assertNotSelf(actor, user, "delete");
        protectLastSuperAdmin(user, "delete");
        assertCanGrant(actor, user.getRoles());
        user.setDeletedAt(Instant.now());
        user.setStatus(UserStatus.INACTIVE);
        user.setUpdatedBy(actor.userId());
        userRepository.save(user);
        refreshSessionRepository.revokeAllForUser(id, "DELETED", Instant.now());
        auditService.record(AuditAction.USER_DELETED, AuditModule.USERS, "User", id,
                "Soft-deleted " + user.getEmail(), null);
    }

    // =================================================================
    // Invariants
    // =================================================================

    /**
     * The actor may only grant roles whose permission set is contained in the actor's own
     * permissions. A SUPER_ADMIN holds every permission, so this collapses to "any role" for them.
     */
    public void assertCanGrant(UserPrincipal actor, Set<Role> roles) {
        Set<String> actorPermissions = new HashSet<>(actor.permissions());
        for (Role role : roles) {
            if (!actorPermissions.containsAll(role.permissionCodes())) {
                auditService.record("PRIVILEGE_ESCALATION_BLOCKED", AuditModule.ROLES, "Role", role.getId(),
                        "Blocked attempt to grant role " + role.getCode() + " beyond actor authority", null);
                throw new BusinessRuleException(ApiErrorCode.PRIVILEGE_ESCALATION,
                        "You cannot grant a role with permissions you do not hold");
            }
        }
    }

    private void protectLastSuperAdmin(User target, String action) {
        if (target.getStatus() == UserStatus.ACTIVE
                && target.roleCodes().contains("SUPER_ADMIN")
                && userRepository.countActiveSuperAdmins() <= 1) {
            throw new BusinessRuleException(ApiErrorCode.LAST_SUPER_ADMIN,
                    "You cannot " + action + " the last active super administrator");
        }
    }

    private void assertNotSelf(UserPrincipal actor, User target, String verb) {
        if (actor.userId().equals(target.getId())) {
            throw new ForbiddenException("You cannot " + verb + " your own account");
        }
    }

    // =================================================================
    // Helpers
    // =================================================================

    private User require(Long id) {
        return userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
    }

    private Set<Role> resolveRoles(Set<String> codes) {
        Set<Role> roles = new HashSet<>();
        for (String code : codes) {
            roles.add(roleRepository.findByCode(code)
                    .orElseThrow(() -> new BusinessRuleException("Unknown role: " + code)));
        }
        return roles;
    }

    private static Set<String> roleCodes(Set<Role> roles) {
        return roles.stream().map(Role::getCode).collect(Collectors.toSet());
    }

    private static String normalise(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String randomPassword() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** CSV export gated by EXPORT_USERS. Contains no secrets — only directory-style fields. */
    @Transactional(readOnly = true)
    public String exportCsv(UserPrincipal actor) {
        List<User> users = userRepository.findAll((root, q, cb) -> cb.isNull(root.get("deletedAt")),
                org.springframework.data.domain.Sort.by("id"));
        StringBuilder csv = new StringBuilder();
        csv.append("id,email,first_name,last_name,designation,status,roles,email_verified,")
           .append("two_factor_enabled,last_login_at,created_at\r\n");
        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ISO_INSTANT;
        for (User user : users) {
            csv.append(user.getId()).append(',');
            csv.append(csvField(user.getEmail())).append(',');
            csv.append(csvField(user.getFirstName())).append(',');
            csv.append(csvField(user.getLastName())).append(',');
            csv.append(csvField(user.getDesignation())).append(',');
            csv.append(user.getStatus().name()).append(',');
            csv.append(csvField(String.join("|", user.roleCodes()))).append(',');
            csv.append(user.isEmailVerified()).append(',');
            csv.append(user.isTwoFactorEnabled()).append(',');
            csv.append(user.getLastLoginAt() == null ? "" : formatter.format(user.getLastLoginAt())).append(',');
            csv.append(formatter.format(user.getCreatedAt())).append("\r\n");
        }
        auditService.record(AuditAction.DATA_EXPORTED, AuditModule.USERS, "User", null,
                "User directory exported to CSV (" + users.size() + " rows)", null);
        return csv.toString();
    }

    /**
     * Neutralises CSV injection: a cell beginning with a formula character is prefixed with a
     * single quote so spreadsheet applications treat it as text.
     */
    private static String csvField(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        if (!escaped.isEmpty() && "=+-@\t\r".indexOf(escaped.charAt(0)) >= 0) {
            escaped = "'" + escaped;
        }
        return "\"" + escaped + "\"";
    }
}
