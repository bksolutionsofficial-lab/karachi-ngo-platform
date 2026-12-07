package com.ngo.platform.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Set;

public record CreateUserRequest(
        @NotBlank @Email @Size(max = 190) String email,
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName,
        @Size(max = 40) String phone,
        @Size(max = 120) String designation,
        @NotEmpty(message = "Assign at least one role") Set<String> roleCodes,
        /** When true, an invitation is emailed instead of a password being set by the admin. */
        boolean sendInvitation) {
}
