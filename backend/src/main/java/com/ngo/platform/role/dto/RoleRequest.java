package com.ngo.platform.role.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

public record RoleRequest(
        @NotBlank @Size(max = 60)
        @Pattern(regexp = "^[A-Z][A-Z0-9_]{2,59}$",
                message = "Use upper-case letters, digits and underscores, starting with a letter")
        String code,
        @NotBlank @Size(max = 120) String name,
        @Size(max = 255) String description,
        @NotNull Set<String> permissionCodes) {
}
