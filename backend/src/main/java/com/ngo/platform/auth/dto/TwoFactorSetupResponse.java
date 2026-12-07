package com.ngo.platform.auth.dto;

import java.util.List;

public record TwoFactorSetupResponse(
        String secret,
        String otpauthUri,
        /** Shown once at enrolment; only hashes are stored. */
        List<String> recoveryCodes) {
}
