package com.ngo.platform.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TwoFactorConfirmRequest(
        @NotBlank @Size(max = 64) String code) {
}
