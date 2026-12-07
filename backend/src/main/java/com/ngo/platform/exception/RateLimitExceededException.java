package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class RateLimitExceededException extends BaseApiException {
    public RateLimitExceededException(String message) {
        super(ApiErrorCode.RATE_LIMITED, HttpStatus.TOO_MANY_REQUESTS, message);
    }
}
