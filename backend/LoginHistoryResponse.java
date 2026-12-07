package com.ngo.platform.auth.dto;

import com.ngo.platform.auth.LoginHistory;
import java.time.Instant;

public record LoginHistoryResponse(
        Long id,
        String emailAttempted,
        boolean success,
        String failureReason,
        String ipAddress,
        String userAgent,
        Instant createdAt) {

    public static LoginHistoryResponse from(LoginHistory history) {
        return new LoginHistoryResponse(history.getId(), history.getEmailAttempted(), history.isSuccess(),
                history.getFailureReason(), history.getIpAddress(), history.getUserAgent(),
                history.getCreatedAt());
    }
}
