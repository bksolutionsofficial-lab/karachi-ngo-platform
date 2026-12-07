package com.ngo.platform.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TwoFactorLoginRequest(
        @NotBlank String challengeToken,
        /** Six-digit TOTP code or a recovery code in xxxx-xxxx form. */
        @NotBlank @Size(max = 20) String code) {
}
