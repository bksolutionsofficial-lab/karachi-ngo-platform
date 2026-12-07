package com.ngo.platform.user;

import com.ngo.platform.audit.AuditLog;
import com.ngo.platform.audit.AuditService;
import com.ngo.platform.auth.dto.LoginHistoryResponse;
import com.ngo.platform.auth.LoginHistoryRepository;
import com.ngo.platform.auth.dto.SessionResponse;
import com.ngo.platform.auth.RefreshSessionRepository;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.common.dto.PageResponse;
import com.ngo.platform.common.enums.UserStatus;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.user.dto.AdminPasswordResetRequest;
import com.ngo.platform.user.dto.AssignRolesRequest;
import com.ngo.platform.user.dto.CreateUserRequest;
import com.ngo.platform.user.dto.UpdateUserRequest;
import com.ngo.platform.user.dto.UpdateUserStatusRequest;
import com.ngo.platform.user.dto.UserDetailResponse;
import com.ngo.platform.user.dto.UserSummaryResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/users")
@Tag(name = "Admin — Users", description = "Staff user lifecycle management")
public class UserController {

    private static final int MAX_PAGE_SIZE = 100;

    private final UserService userService;
    private final LoginHistoryRepository loginHistoryRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final AuditService auditService;

    public UserController(UserService userService, LoginHistoryRepository loginHistoryRepository,
                          RefreshSessionRepository refreshSessionRepository, AuditService auditService) {
        this.userService = userService;
        this.loginHistoryRepository = loginHistoryRepository;
        this.refreshSessionRepository = refreshSessionRepository;
        this.auditService = auditService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_USER')")
    @Operation(summary = "Search staff users")
    public ResponseEntity<PageResponse<UserSummaryResponse>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort) {
        Page<UserSummaryResponse> result = userService.search(q, role, status,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), parseSort(sort)));
        return ResponseEntity.ok(PageResponse.of(result));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_USER')")
    @Operation(summary = "Read a staff user")
    public ResponseEntity<UserDetailResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(userService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Create a staff user or invite one by email")
    public ResponseEntity<UserDetailResponse> create(@Valid @RequestBody CreateUserRequest request,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(userService.create(request, actor));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Update a staff user's profile")
    public ResponseEntity<UserDetailResponse> update(@PathVariable Long id,
                                                     @Valid @RequestBody UpdateUserRequest request,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(userService.update(id, request, actor));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Activate, deactivate or suspend a user")
    public ResponseEntity<UserDetailResponse> updateStatus(@PathVariable Long id,
                                                           @Valid @RequestBody UpdateUserStatusRequest request,
                                                           @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(userService.updateStatus(id, UserStatus.valueOf(request.status()),
                request.reason(), actor));
    }

    @PostMapping("/{id}/unlock")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Clear a temporary account lockout")
    public ResponseEntity<ApiMessage> unlock(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal actor) {
        userService.unlock(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Account unlocked"));
    }

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('MANAGE_ROLES')")
    @Operation(summary = "Replace a user's roles")
    public ResponseEntity<UserDetailResponse> assignRoles(@PathVariable Long id,
                                                          @Valid @RequestBody AssignRolesRequest request,
                                                          @AuthenticationPrincipal UserPrincipal actor) {
        return ResponseEntity.ok(userService.assignRoles(id, request, actor));
    }

    @PostMapping("/{id}/password-reset")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Send a reset email or set a temporary password")
    public ResponseEntity<ApiMessage> resetPassword(@PathVariable Long id,
                                                    @Valid @RequestBody AdminPasswordResetRequest request,
                                                    @AuthenticationPrincipal UserPrincipal actor) {
        userService.adminResetPassword(id, request, actor);
        return ResponseEntity.ok(ApiMessage.of("Password reset initiated"));
    }

    @PostMapping("/{id}/reset-2fa")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Reset a user's two-factor enrolment")
    public ResponseEntity<ApiMessage> resetTwoFactor(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        userService.resetTwoFactor(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Two-factor authentication reset"));
    }

    @PostMapping("/{id}/invite")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Re-send an invitation")
    public ResponseEntity<ApiMessage> resendInvitation(@PathVariable Long id,
                                                       @AuthenticationPrincipal UserPrincipal actor) {
        userService.resendInvitation(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Invitation re-sent"));
    }

    @PostMapping("/{id}/revoke-sessions")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Revoke all of a user's sessions")
    public ResponseEntity<ApiMessage> revokeSessions(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal actor) {
        userService.revokeSessions(id, actor);
        return ResponseEntity.ok(ApiMessage.of("Sessions revoked"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('MANAGE_USERS')")
    @Operation(summary = "Soft-delete a user")
    public ResponseEntity<ApiMessage> delete(@PathVariable Long id,
                                             @AuthenticationPrincipal UserPrincipal actor) {
        userService.softDelete(id, actor);
        return ResponseEntity.ok(ApiMessage.of("User deleted"));
    }

    @GetMapping("/{id}/sessions")
    @PreAuthorize("hasAuthority('VIEW_USER')")
    @Operation(summary = "List a user's active sessions")
    public ResponseEntity<List<SessionResponse>> sessions(@PathVariable Long id) {
        List<SessionResponse> sessions = refreshSessionRepository
                .findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(id, Instant.now())
                .stream()
                .map(session -> SessionResponse.from(session, null))
                .toList();
        return ResponseEntity.ok(sessions);
    }

    @GetMapping("/{id}/login-history")
    @PreAuthorize("hasAuthority('VIEW_USER')")
    @Operation(summary = "Sign-in history for a user")
    public ResponseEntity<PageResponse<LoginHistoryResponse>> loginHistory(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<LoginHistoryResponse> result = loginHistoryRepository
                .findByUserIdOrderByCreatedAtDesc(id,
                        PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE)))
                .map(LoginHistoryResponse::from);
        return ResponseEntity.ok(PageResponse.of(result));
    }

    @GetMapping("/{id}/audit")
    @PreAuthorize("hasAuthority('VIEW_USER_AUDIT')")
    @Operation(summary = "Audit entries recorded against a user")
    public ResponseEntity<PageResponse<AuditEntry>> auditHistory(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<AuditEntry> result = auditService.search(null, null, id, null, null,
                        PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                                Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(AuditEntry::from);
        return ResponseEntity.ok(PageResponse.of(result));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAuthority('EXPORT_USERS')")
    @Operation(summary = "Export users to CSV")
    public ResponseEntity<String> export(@AuthenticationPrincipal UserPrincipal actor) {
        String csv = userService.exportCsv(actor);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"users.csv\"")
                .body(csv);
    }

    private static Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        String[] parts = sort.split(",");
        String property = switch (parts[0]) {
            case "email", "firstName", "lastName", "status", "lastLoginAt", "createdAt" -> parts[0];
            default -> "createdAt";
        };
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1])
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, property);
    }

    /** Compact audit projection for the user detail screen. */
    public record AuditEntry(Long id, String action, String module, String summary, String ipAddress,
                             Instant createdAt) {
        public static AuditEntry from(AuditLog log) {
            return new AuditEntry(log.getId(), log.getAction(), log.getModule(), log.getSummary(),
                    log.getIpAddress(), log.getCreatedAt());
        }
    }
}
