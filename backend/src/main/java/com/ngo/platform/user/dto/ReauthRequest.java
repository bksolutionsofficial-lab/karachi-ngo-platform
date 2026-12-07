package com.ngo.platform.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Password re-verification envelope for sensitive administrative operations. */
public record ReauthRequest(
        @NotBlank @Size(max = 200) String password) {
}
