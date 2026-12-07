package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

/** Base for all exceptions that map to a deliberate, documented API response. */
public abstract class BaseApiException extends RuntimeException {

    private final ApiErrorCode errorCode;
    private final HttpStatus status;

    protected BaseApiException(ApiErrorCode errorCode, HttpStatus status, String message) {
        super(message);
        this.errorCode = errorCode;
        this.status = status;
    }

    public ApiErrorCode getErrorCode() {
        return errorCode;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
