package com.ngo.platform.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUserStatusRequest(
        @NotBlank @Pattern(regexp = "ACTIVE|INACTIVE|SUSPENDED|PENDING") String status,
        @Size(max = 300) String reason) {
}
