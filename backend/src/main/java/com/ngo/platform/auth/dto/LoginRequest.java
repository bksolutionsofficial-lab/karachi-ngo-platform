package com.ngo.platform.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(min = 8, max = 200) String password,
        /** Cloudflare Turnstile token; may be empty while the provider is disabled. */
        String captchaToken) {
}
