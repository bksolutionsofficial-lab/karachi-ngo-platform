package com.ngo.platform.user.dto;

import jakarta.validation.constraints.Size;

/**
 * An administrator either triggers a reset email ({@code sendEmail=true}) or sets a temporary
 * password that the user must change at next sign-in.
 */
public record AdminPasswordResetRequest(
        boolean sendEmail,
        @Size(min = 12, max = 128) String temporaryPassword,
        boolean forceChange) {
}
