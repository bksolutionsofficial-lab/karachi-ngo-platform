package com.ngo.platform.permission.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PermissionRequest(
        @NotBlank @Size(max = 80)
        @Pattern(regexp = "^[A-Z][A-Z0-9_]{2,79}$")
        String code,
        @NotBlank @Size(max = 120) String name,
        @Size(max = 255) String description,
        @NotBlank @Size(max = 40) String module) {
}
