package com.ngo.platform.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record InvitationAcceptRequest(
        @NotBlank @Size(max = 200) String token,
        @NotBlank @Size(min = 12, max = 128) String newPassword,
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName) {
}
