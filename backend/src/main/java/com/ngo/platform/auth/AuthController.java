package com.ngo.platform.auth;

import com.ngo.platform.auth.dto.InvitationAcceptRequest;
import com.ngo.platform.auth.dto.LoginHistoryResponse;
import com.ngo.platform.auth.dto.LoginRequest;
import com.ngo.platform.auth.dto.LoginResponse;
import com.ngo.platform.auth.dto.PasswordChangeRequest;
import com.ngo.platform.auth.dto.PasswordResetConfirmRequest;
import com.ngo.platform.auth.dto.PasswordResetRequest;
import com.ngo.platform.auth.dto.SessionResponse;
import com.ngo.platform.auth.dto.TwoFactorConfirmRequest;
import com.ngo.platform.auth.dto.TwoFactorDisableRequest;
import com.ngo.platform.auth.dto.TwoFactorLoginRequest;
import com.ngo.platform.auth.dto.TwoFactorSetupResponse;
import com.ngo.platform.common.dto.ApiMessage;
import com.ngo.platform.security.UserPrincipal;
import com.ngo.platform.user.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Sign-in, session lifecycle, 2FA and password management")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/login")
    @Operation(summary = "Sign in", description = "Returns an access token, or a 2FA challenge when required. "
            + "Sets the refresh cookie on success.")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request,
                                               HttpServletRequest httpRequest,
                                               HttpServletResponse httpResponse) {
        AuthService.Result result = authService.login(request, httpRequest, httpResponse);
        if (result.isChallenge()) {
            return ResponseEntity.ok(result.challenge());
        }
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/2fa/login-verify")
    @Operation(summary = "Complete a 2FA sign-in challenge")
    public ResponseEntity<LoginResponse> verifyTwoFactor(@Valid @RequestBody TwoFactorLoginRequest request,
                                                         HttpServletRequest httpRequest,
                                                         HttpServletResponse httpResponse) {
        AuthService.Result result = authService.verifyTwoFactor(request.challengeToken(), request.code(),
                httpRequest, httpResponse);
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate the refresh token and issue a new access token")
    public ResponseEntity<LoginResponse> refresh(HttpServletRequest httpRequest,
                                                 HttpServletResponse httpResponse) {
        return ResponseEntity.ok(authService.refresh(httpRequest, httpResponse).response());
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke the current session")
    public ResponseEntity<ApiMessage> logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        authService.logout(httpRequest, httpResponse);
        return ResponseEntity.ok(ApiMessage.of("Signed out"));
    }

    @GetMapping("/me")
    @Operation(summary = "Current user profile and resolved permissions")
    public ResponseEntity<LoginResponse.AuthUser> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.currentUser(principal));
    }

    @GetMapping("/sessions")
    @Operation(summary = "List the caller's active sessions")
    public ResponseEntity<List<SessionResponse>> sessions(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.listSessions(principal));
    }

    @DeleteMapping("/sessions/{sessionId}")
    @Operation(summary = "Revoke one of the caller's sessions")
    public ResponseEntity<ApiMessage> revokeSession(@AuthenticationPrincipal UserPrincipal principal,
                                                    @PathVariable UUID sessionId) {
        authService.revokeSession(principal, sessionId);
        return ResponseEntity.ok(ApiMessage.of("Session revoked"));
    }

    @PostMapping("/sessions/revoke-all")
    @Operation(summary = "Revoke all of the caller's sessions")
    public ResponseEntity<ApiMessage> revokeAll(@AuthenticationPrincipal UserPrincipal principal) {
        authService.revokeAllOtherSessions(principal);
        return ResponseEntity.ok(ApiMessage.of("All sessions revoked"));
    }

    @GetMapping("/login-history")
    @Operation(summary = "Recent sign-in attempts for the caller")
    public ResponseEntity<Page<LoginHistoryResponse>> loginHistory(@AuthenticationPrincipal UserPrincipal principal,
                                                                   @RequestParam(defaultValue = "0") int page,
                                                                   @RequestParam(defaultValue = "20") int size) {
        Page<LoginHistoryResponse> result = authService.loginHistory(principal,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
        return ResponseEntity.ok(result);
    }

    @PostMapping("/2fa/setup")
    @Operation(summary = "Start TOTP enrolment (returns secret, otpauth URI and recovery codes)")
    public ResponseEntity<TwoFactorSetupResponse> setupTwoFactor(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.beginTwoFactorEnrolment(principal));
    }

    @PostMapping("/2fa/confirm")
    @Operation(summary = "Confirm TOTP enrolment with a valid code")
    public ResponseEntity<ApiMessage> confirmTwoFactor(@AuthenticationPrincipal UserPrincipal principal,
                                                       @Valid @RequestBody TwoFactorConfirmRequest request) {
        authService.confirmTwoFactor(principal, request.code());
        return ResponseEntity.ok(ApiMessage.of("Two-factor authentication enabled"));
    }

    @PostMapping("/2fa/disable")
    @Operation(summary = "Disable TOTP (requires password and a current code)")
    public ResponseEntity<ApiMessage> disableTwoFactor(@AuthenticationPrincipal UserPrincipal principal,
                                                       @Valid @RequestBody TwoFactorDisableRequest request) {
        authService.disableTwoFactor(principal, request.password(), request.code());
        return ResponseEntity.ok(ApiMessage.of("Two-factor authentication disabled"));
    }

    @PostMapping("/password/change")
    @Operation(summary = "Change the caller's password")
    public ResponseEntity<ApiMessage> changePassword(@AuthenticationPrincipal UserPrincipal principal,
                                                     @Valid @RequestBody PasswordChangeRequest request) {
        authService.changePassword(principal, request.currentPassword(), request.newPassword());
        return ResponseEntity.ok(ApiMessage.of("Password changed"));
    }

    @PostMapping("/password/forgot")
    @Operation(summary = "Request a password reset link")
    public ResponseEntity<ApiMessage> forgotPassword(@Valid @RequestBody PasswordResetRequest request,
                                                     HttpServletRequest httpRequest) {
        authService.requestPasswordReset(request.email(), request.captchaToken(), httpRequest);
        return ResponseEntity.ok(ApiMessage.of("If an account matches that address, a reset link has been sent."));
    }

    @PostMapping("/password/reset")
    @Operation(summary = "Complete a password reset")
    public ResponseEntity<ApiMessage> resetPassword(@Valid @RequestBody PasswordResetConfirmRequest request) {
        authService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.ok(ApiMessage.of("Password updated. Sign in with your new password."));
    }

    @PostMapping("/invitation/accept")
    @Operation(summary = "Accept a staff invitation and set a password")
    public ResponseEntity<ApiMessage> acceptInvitation(@Valid @RequestBody InvitationAcceptRequest request) {
        userService.acceptInvitation(request);
        return ResponseEntity.ok(ApiMessage.of("Account activated. You can sign in now."));
    }
}
